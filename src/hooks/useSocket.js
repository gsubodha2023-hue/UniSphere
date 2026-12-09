import { useEffect } from "react";
import { io } from "socket.io-client";
import { useDispatch, useSelector } from "react-redux";
import { addNotification } from "../redux/slices/notificationSlice";

const useSocket = () => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.user?.token);

  useEffect(() => {
    if (!token) return undefined;

    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.PROD
        ? window.location.origin
        : "http://localhost:5000");

    const socket = io(socketUrl, {
      transports: ["websocket"],
      auth: {
        token,
      },
      autoConnect: false,
    });

    const handleNotification = (data) => {
      dispatch(addNotification(data));
    };

    const handleConnectionError = () => {
      console.warn("Notification connection unavailable");
    };

    socket.on("notification", handleNotification);
    socket.on("connect_error", handleConnectionError);

    socket.connect();

    return () => {
      socket.off("notification", handleNotification);
      socket.off("connect_error", handleConnectionError);
      socket.disconnect();
    };
  }, [token, dispatch]);
};

export default useSocket;
