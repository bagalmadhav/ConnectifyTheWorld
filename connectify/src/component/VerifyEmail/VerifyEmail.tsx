
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useRecoilValue } from "recoil";
import { apiURL } from "../../recoil/atom";

type VerificationStatus = "loading" | "success" | "error";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const url = useRecoilValue(apiURL);

  const [status, setStatus] = useState<VerificationStatus>("loading");
  const [message, setMessage] = useState(
    "Verifying your email address..."
  );

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await axios.post(
          `${url}/api/verify-email`,
          { token }
        );

        setStatus("success");
        setMessage(
          response.data.message ||
            "Your email address has been verified."
        );
      } catch (error: unknown) {
        setStatus("error");

        if (axios.isAxiosError(error)) {
          setMessage(
            error.response?.data?.message ||
              "Verification failed. The link may be invalid or expired."
          );
        } else {
          setMessage("Something went wrong. Please try again.");
        }
      }
    };

    void verifyEmail();
  }, [searchParams, url]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-lg">
        <h1 className="mb-4 text-2xl font-bold text-gray-800">
          Connectify
        </h1>

        {status === "loading" && (
          <p className="text-gray-600">{message}</p>
        )}

        {status === "success" && (
          <>
            <h2 className="mb-3 text-xl font-semibold text-green-600">
              Email Verified!
            </h2>

            <p className="mb-6 text-gray-600">{message}</p>

            <button
              onClick={() => navigate("/")}
              className="rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
            >
              Go to Login
            </button>
          </>
        )}

        {status === "error" && (
          <>
            <h2 className="mb-3 text-xl font-semibold text-red-600">
              Verification Failed
            </h2>

            <p className="mb-6 text-gray-600">{message}</p>

            <button
              onClick={() => navigate("/")}
              className="rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700"
            >
              Go to Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;
