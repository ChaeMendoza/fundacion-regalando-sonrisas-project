const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
  'auth/user-not-found': 'El correo o la contraseña no son correctos.',
  'auth/wrong-password': 'El correo o la contraseña no son correctos.',
  'auth/email-already-in-use': 'Ya existe una cuenta registrada con ese correo.',
  'auth/invalid-email': 'Ingresa un correo electrónico válido.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Hubo demasiados intentos. Espera un momento e inténtalo de nuevo.',
  'auth/network-request-failed':
    'No fue posible conectar. Revisa tu conexión e inténtalo de nuevo.',
  'auth/operation-not-allowed': 'El registro con correo y contraseña no está habilitado.',
  // Firestore responde con estos códigos dentro de canalizaciones HTTP 200.
  'permission-denied':
    'No fue posible guardar los datos de la cuenta. Contacta con el administrador del sistema.',
  unavailable: 'El servicio no está disponible en este momento. Inténtalo de nuevo más tarde.',
  // La cuenta existe en Authentication pero falta completar su perfil.
  'registration/incomplete':
    'La cuenta se creó, pero no se pudo completar el perfil. Inicia sesión para continuar.',
  'registration/rollback-failed':
    'La cuenta se creó, pero no se pudo finalizar el registro. Contacta con el administrador del sistema.',
};

export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
      ? error.code
      : '';
  const message = AUTH_ERROR_MESSAGES[code];

  if (!message) {
    // Sólo el código: nunca se registran credenciales ni datos de la solicitud.
    console.error(`Error no reconocido durante la autenticación (${code || 'sin código'})`);
    return 'No fue posible completar la solicitud. Inténtalo de nuevo más tarde.';
  }

  return message;
}
