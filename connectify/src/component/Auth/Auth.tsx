
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useRecoilState, useRecoilValue } from 'recoil';
import axios from 'axios';
import { apiURL, authLoading, logined, user } from '../../recoil/atom';

export default function Auth() {
  const [isLogined, setLogined] = useRecoilState(logined);
  const [loading, setLoading] = useRecoilState(authLoading);
  const setUser = useRecoilState(user)[1];
  const api = useRecoilValue(apiURL);
  const location = useLocation();

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const response = await axios.get(
          `${api}/api/getuserdetails`,
          { withCredentials: true }
        );

        if (!active) return;

        setUser(response.data.user);
        setLogined(true);
      } catch (error) {
        if (!active) return;

        setLogined(false);
        setUser({ name: '', email: '', _id: '' });
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [api, setLogined, setLoading, setUser]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-lg font-semibold">Verifying your session...</p>
      </div>
    );
  }

  if (!isLogined) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
