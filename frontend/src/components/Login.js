/*import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
//import "../components/Login.css";
import "./Login.css";

const Login = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isSignUp) {
      // Sign Up Logic
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match!");
        return;
      }
      try {
        const response = await axios.post("http://localhost:5000/api/signup", formData);
        if (response.data.success) {
          alert("Sign up successful! Please log in.");
          setIsSignUp(false);
        } else {
          setError("Sign up failed!");
        }
      } catch (error) {
        setError("Error signing up!");
      }
    } else {
      // Login Logic
      try {
        const response = await axios.post("http://localhost:5000/api/login", {
          email: formData.email,
          password: formData.password
        });
        if (response.data.user) {
          onLogin(response.data.user);
          navigate("/");
        } else {
          setError("Invalid credentials");
        }
      } catch (error) {
        setError("Login failed. Please try again.");
      }
    }
  };

  return (
    <div className="login-container">
      <h1 className="workflow-text">WorkFlow</h1>
      <h2>{isSignUp ? "Create your account" : "Sign in"}</h2>
      <p className="subtitle">{isSignUp ? "Sign up for WorkFlow" : "Use your WorkFlow account"}</p>
      {error && <p className="error-message">{error}</p>}
      
      <form onSubmit={handleSubmit}>
        {isSignUp && (
          <div className="input-group">
            <label>Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} required />
          </div>
        )}
        <div className="input-group">
          <label>Email</label>
          <input type="email" name="email" value={formData.email} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <label>Password</label>
          <input type="password" name="password" value={formData.password} onChange={handleChange} required />
        </div>
        {isSignUp && (
          <div className="input-group">
            <label>Confirm Password</label>
            <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required />
          </div>
        )}
        <button type="submit" className="primary-button">{isSignUp ? "Sign Up" : "Next"}</button>
      </form>
      
      <p className="or-separator">OR</p>
      <button className="secondary-button" onClick={() => setIsSignUp(!isSignUp)}>
        {isSignUp ? "Already have an account? Sign in" : "Create account"}
      </button>
    </div>
  );
};

export default Login;*/

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Login.css";

const Login = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isSignUp) {
      // Sign Up Logic
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match!");
        return;
      }

      try {
        const response = await fetch("http://localhost:5000/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        });

        const data = await response.json();
        console.log("Signup response:", data);

        if (response.ok) {
          alert("Signup successful! Please log in.");
          setIsSignUp(false); // Switch back to login form
        } else {
          setError(data.message || "Signup failed!");
        }
      } catch (error) {
        console.error("Signup error:", error);
        setError("Error signing up. Please try again.");
      }
    } else {
      // Login Logic
      try {
        const response = await axios.post("http://localhost:5000/api/login", {
          email: formData.email,
          password: formData.password,
        });

        if (response.data.user) {
          onLogin(response.data.user);
          navigate("/");
        } else {
          setError("Invalid credentials");
        }
      } catch (error) {
        setError("Login failed. Please try again.");
      }
    }
  };

  return (
    <div className="login-container">
      <h1 className="workflow-text">WorkFlow</h1>
      <h2>{isSignUp ? "Create your account" : "Sign in"}</h2>
      <p className="subtitle">
        {isSignUp ? "Sign up for WorkFlow" : "Use your WorkFlow account"}
      </p>
      {error && <p className="error-message">{error}</p>}

      <form onSubmit={handleSubmit}>
        {isSignUp && (
          <div className="input-group">
            <label>Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>
        )}
        <div className="input-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div className="input-group">
          <label>Password</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </div>
        {isSignUp && (
          <div className="input-group">
            <label>Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>
        )}
        <button type="submit" className="primary-button">
          {isSignUp ? "Sign Up" : "Sign In"}
        </button>
      </form>

      <p className="or-separator">OR</p>
      <button
        className="secondary-button"
        onClick={() => setIsSignUp(!isSignUp)}
      >
        {isSignUp ? "Already have an account? Sign in" : "Create account"}
      </button>
    </div>
  );
};

export default Login;