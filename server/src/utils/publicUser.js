export function publicUser(user) {
  if (!user) {
    return null;
  }

  if (typeof user !== 'object') {
    return user;
  }

  if (!('name' in user) && !('email' in user) && !('_id' in user) && typeof user.toObject !== 'function') {
    return user;
  }

  const doc = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete doc.passwordHash;
  return doc;
}
