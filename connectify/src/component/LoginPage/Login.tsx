
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconHeart, IconMessageCircle } from "@tabler/icons-react";

import LoginLeft from "./LoginLeft";
import LoginRight from "./LoginRight";
import logo from "../../assets/logo.png";

export default function Login() {
  const [currentTime, setCurrentTime] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(
        new Date().toLocaleString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          weekday: "short",
          day: "2-digit",
          month: "short",
        })
      );
    };

    updateTime();

    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="login-page">
      {/* Background decoration */}
      <div className="login-glow login-glow-one" />
      <div className="login-glow login-glow-two" />

      {/* Header */}
      <header className="login-header">
        <div
          className="login-brand"
          onClick={() => navigate("/")}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter") navigate("/");
          }}
        >
          <img src={logo} alt="Connectify logo" />
          <span>Connectify The World</span>
        </div>

        <div className="login-header-right">
          <span className="login-clock">{currentTime}</span>

          <button
            className="signup-header-button"
            onClick={() => navigate("/register")}
          >
            Create account
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="login-main">
        <section className="login-intro">
          <div className="login-intro-badge">
            <span className="live-indicator" />
            YOUR SPACE TO CONNECT
          </div>

          <h1>
            Connect.
            <br />
            Collaborate.
            <br />
            <span>Communicate.</span>
          </h1>

          <p className="login-intro-description">
            Bring your conversations, meetings and team
            collaboration together in one place.
          </p>

          <div className="login-feature-points">
            <div>
              <IconMessageCircle size={19} />
              <span>Meaningful conversations</span>
            </div>
            <div>
              <span className="feature-dot">●</span>
              <span>Stay connected with your team</span>
            </div>
          </div>

          <div className="login-testimonial-container">
            <LoginLeft />
          </div>
        </section>

        <section className="login-form-section">
          <LoginRight />
        </section>
      </main>

      {/* Footer */}
      <footer className="login-footer">
        <div className="login-footer-left">
          © {new Date().getFullYear()} Connectify. All rights reserved.
        </div>

        <div className="login-footer-links">
          <a
            href="https://github.com/bagalmadhav/ConnectifyTheWorld"
            target="_blank"
            rel="noopener noreferrer"
          >
            Source Code
          </a>

          <a
            href="https://github.com/bagalmadhav"
            target="_blank"
            rel="noopener noreferrer"
          >
            More Projects
          </a>

          <a
            href="https://github.com/bagalmadhav"
            target="_blank"
            rel="noopener noreferrer"
          >
            Portfolio
          </a>
        </div>

        <div className="login-footer-credit">
          Made with <IconHeart size={15} /> for better connections
        </div>
      </footer>
    </div>
  );
}
