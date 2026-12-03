// Vérification des identifiants administrateur (variables d'environnement
// ADMIN_USERNAME / ADMIN_PASSWORD), partagée par toutes les routes /api/admin.

export function checkCredentials(username: unknown, password: unknown): boolean {
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPassword = process.env.ADMIN_PASSWORD;
  return Boolean(expectedPassword) && username === expectedUser && password === expectedPassword;
}

export function isAdminRequest(req: Request): boolean {
  return checkCredentials(req.headers.get('x-admin-username'), req.headers.get('x-admin-password'));
}
