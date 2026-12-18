
import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { NextUIProvider } from "@nextui-org/react";
import { RecoilRoot } from "recoil";
import { ChakraProvider } from "@chakra-ui/react";

import WebSocketProvider from "./component/WebSocket/WebSocketProvider";

const Login = lazy(() => import("./component/LoginPage/Login"));
const Register = lazy(() => import("./component/Register/register"));
const Auth = lazy(() => import("./component/Auth/Auth"));
const Dashboard = lazy(() => import("./component/Dashboard/Dashboard"));
const RequestPage = lazy(() => import("./component/Request/Request"));
const Videocall = lazy(() => import("./component/VideoCall/videocall"));
const Logout = lazy(() => import("./component/Logout/Logout"));
const NotFound = lazy(() => import("./component/Notfound/Notfound"));
const VerifyEmail = lazy(
  () => import("./component/VerifyEmail/VerifyEmail")
);

function App() {
  return (
    <RecoilRoot>
      <NextUIProvider>
        <BrowserRouter>
          <ChakraProvider>
            <WebSocketProvider>
              <Suspense
                fallback={
                  <div className="h-screen w-screen flex justify-center items-center">
                    Loading...
                  </div>
                }
              >
                <Routes>
                  {/* Protected Routes */}
                  <Route element={<Auth />}>
                    <Route
                      path="/dashboard/*"
                      element={<Dashboard />}
                    />
                    <Route
                      path="/request"
                      element={<RequestPage />}
                    />
                    <Route
                      path="/meeting"
                      element={<Videocall />}
                    />
                    <Route
                      path="/logout"
                      element={<Logout />}
                    />
                  </Route>

                  {/* Public Routes */}
                  <Route path="/" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route
                    path="/verify-email"
                    element={<VerifyEmail />}
                  />

                  {/* Fallback Route */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </WebSocketProvider>
          </ChakraProvider>
        </BrowserRouter>
      </NextUIProvider>
    </RecoilRoot>
  );
}

export default App;
