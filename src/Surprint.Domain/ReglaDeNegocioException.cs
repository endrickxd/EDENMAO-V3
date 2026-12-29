namespace Surprint.Domain;

/// <summary>Una operación que el negocio no permite. El mensaje se muestra al usuario.</summary>
public class ReglaDeNegocioException(string mensaje) : Exception(mensaje);
