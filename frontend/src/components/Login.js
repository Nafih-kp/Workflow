import "./Login.css";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Login = ({ onLogin }) => {
  const [isSignup, setIsSignup] = useState(false); // Toggle between login and signup
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (isSignup) {
        // Signup request
        const response = await axios.post("http://localhost:5000/api/signup", {
          username,
          email,
          password,
        });
        alert("Signup successful! Please log in.");
        setIsSignup(false); // Switch to login after signup
      } else {
        // Login request
        const response = await axios.post("http://localhost:5000/api/login", {
          email,
          password,
        });

        if (response.data.user) {
          localStorage.setItem("user", JSON.stringify(response.data.user));
          onLogin(response.data.user);
          navigate("/"); // Redirect to Dashboard
        } else {
          setError("Invalid email or password.");
        }
      }
    } catch (error) {
      setError("Error: " + (error.response?.data?.message || "Something went wrong"));
    }
  };

  return (
    <div className="login-container">
      <h2>{isSignup ? "Sign Up for TeamFlow" : "Login to TeamFlow"}</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        {isSignup && (
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="primary-button">
          {isSignup ? "Sign Up" : "Login"}
        </button>
      </form>
      <p onClick={() => setIsSignup(!isSignup)} style={{ cursor: "pointer", color: "blue" }}>
        {isSignup ? "Already have an account? Log in" : "Don't have an account? Sign up"}
      </p>
    </div>
  );
};

export default Login;
