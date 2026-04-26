import { Server } from 'socket.io';
import { verifyToken } from './utils/token.js';
import { User } from './models/User.js';
import { Booking } from './models/Booking.js';
import { publicUser } from './utils/publicUser.js';

export function initializeSocket(httpServer, clientUrl) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientUrl,
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next();
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.sub);
      if (user) {
        socket.user = publicUser(user);
        socket.join(`user:${user._id.toString()}`);
      }
      next();
    } catch (error) {
      next(new Error('Unauthorized socket connection'));
    }
  });

  io.on('connection', socket => {
    socket.on('chat:join', async ({ bookingId }) => {
      if (!socket.user || !bookingId) {
        return;
      }

      const booking = await Booking.findById(bookingId).lean();
      if (!booking) {
        return;
      }

      const isParticipant =
        String(booking.renter) === String(socket.user._id) ||
        String(booking.owner) === String(socket.user._id);

      if (isParticipant || socket.user.role === 'admin') {
        socket.join(`booking:${bookingId}`);
      }
    });
  });

  return io;
}
