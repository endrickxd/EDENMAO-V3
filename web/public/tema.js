// Se ejecuta antes de pintar para que el modo oscuro no parpadee en blanco.
var tema = localStorage.getItem('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro')
document.documentElement.dataset.tema = tema
