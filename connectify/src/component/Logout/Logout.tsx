
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useRecoilValue, useSetRecoilState } from "recoil";
import {
  apiURL,
  logined,
  user,
  websocketstate,
} from "../../recoil/atom";

export default function Logout() {
  const navigate = useNavigate();
  const api = useRecoilValue(apiURL);

  const setLogined = useSetRecoilState(logined);
  const setUser = useSetRecoilState(user);
  const setWebsocket = useSetRecoilState(websocketstate);

  const logoutStarted = useRef(false);

  useEffect(() => {
    if (logoutStarted.current) return;
    logoutStarted.current = true;

    const performLogout = async () => {
      try {
        await axios.post(
          `${api}/api/logout`,
          {},
          { withCredentials: true }
        );
      } catch (error) {
        console.error("Backend logout failed:", error);
      } finally {
        setLogined(false);
        setUser({ name: "", email: "", _id: "" });

        setWebsocket((currentSocket) => {
          if (currentSocket) {
            currentSocket.close();
          }
          return null;
        });

        navigate("/", { replace: true });
      }
    };

    void performLogout();
  }, [api, navigate, setLogined, setUser, setWebsocket]);

  return (
    <div className="h-screen w-screen flex justify-center items-center">
      <h1>Logging out...</h1>
    </div>
  );
}
