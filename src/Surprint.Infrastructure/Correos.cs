using System.Threading.Channels;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;
using Surprint.Application;
using Surprint.Domain;

namespace Surprint.Infrastructure;

public class OpcionesCorreo
{
    public string Servidor { get; set; } = "";
    public int Puerto { get; set; } = 587;
    public string Usuario { get; set; } = "";
    public string Clave { get; set; } = "";
    public string Remitente { get; set; } = "";
    public string Carpeta { get; set; } = "";
}

public class ColaDeCorreos(IOptions<OpcionesCorreo> correo, IOptions<OpcionesTienda> tienda) : ICorreos
{
    private readonly Channel<Correo> _canal = Channel.CreateBounded<Correo>(500);

    public bool Disponible => tienda.Value.UrlPublica != "" && (correo.Value.Servidor != "" || correo.Value.Carpeta != "");

    public void Encolar(Correo mensaje)
    {
        if (!_canal.Writer.TryWrite(mensaje))
            throw new ReglaDeNegocioException("Hay muchos correos en espera. Inténtalo de nuevo en un momento.");
    }

    public IAsyncEnumerable<Correo> LeerAsync(CancellationToken ct) => _canal.Reader.ReadAllAsync(ct);
}

public class EnvioDeCorreos(ColaDeCorreos cola, IOptions<OpcionesCorreo> opciones, IOptions<OpcionesTienda> tienda,
    IHostEnvironment entorno, ILogger<EnvioDeCorreos> log) : BackgroundService
{
    private const int Intentos = 3;
    private readonly OpcionesCorreo _correo = opciones.Value;

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await foreach (var correo in cola.LeerAsync(ct))
            for (var intento = 1; intento <= Intentos; intento++)
                try
                {
                    await EnviarAsync(correo, ct);
                    break;
                }
                catch (Exception e) when (e is not OperationCanceledException || !ct.IsCancellationRequested)
                {
                    log.LogError(e, "No se pudo enviar el correo «{Asunto}», intento {Intento} de {Total}", correo.Asunto, intento, Intentos);
                    if (intento < Intentos) await Task.Delay(TimeSpan.FromSeconds(5 * intento), ct);
                }
    }

    private async Task EnviarAsync(Correo correo, CancellationToken ct)
    {
        var remitente = _correo.Remitente != "" ? _correo.Remitente : _correo.Usuario != "" ? _correo.Usuario : "tienda@surprint.test";
        using var mensaje = new MimeMessage();
        mensaje.From.Add(new MailboxAddress(tienda.Value.Nombre, remitente));
        mensaje.To.Add(new MailboxAddress(correo.Nombre, correo.Para));
        mensaje.Subject = correo.Asunto;
        mensaje.Body = new BodyBuilder { TextBody = correo.Texto, HtmlBody = correo.Html }.ToMessageBody();

        if (_correo.Servidor == "")
        {
            var carpeta = Path.Combine(entorno.ContentRootPath, _correo.Carpeta);
            Directory.CreateDirectory(carpeta);
            var archivo = Path.Combine(carpeta, $"{DateTime.Now:yyyyMMdd-HHmmss-fff}.eml");
            await mensaje.WriteToAsync(archivo, ct);
            log.LogInformation("Correo de prueba guardado en {Archivo}", archivo);
            return;
        }

        using var smtp = new SmtpClient { Timeout = 20_000 };
        await smtp.ConnectAsync(_correo.Servidor, _correo.Puerto,
            _correo.Puerto == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls, ct);
        if (_correo.Usuario != "") await smtp.AuthenticateAsync(_correo.Usuario, _correo.Clave, ct);
        await smtp.SendAsync(new SmtpSendRequest(mensaje), ct);
        await smtp.DisconnectAsync(true, ct);
    }
}
