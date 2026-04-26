import { Notification } from '../models/Notification.js';

export async function createNotification({
  user,
  type,
  title,
  body,
  link = '',
  metadata = {}
}) {
  const notification = await Notification.create({
    user,
    type,
    title,
    body,
    link,
    metadata
  });

  return notification;
}

export async function notifyAndEmit(io, payload) {
  const notification = await createNotification(payload);
  if (io) {
    io.to(`user:${payload.user.toString()}`).emit('notification:new', notification);
  }
  return notification;
}
