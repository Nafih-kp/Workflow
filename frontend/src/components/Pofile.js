import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css"; // Create a CSS file for styling

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", role: "" });

  // Load user data from localStorage
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser(storedUser);
      setFormData({ name: storedUser.name, email: storedUser.email, role: storedUser.role });
    } else {
      navigate("/login");
    }
  }, [navigate]);

  // Handle input changes
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Simulated update function (this should call an API in a real app)
  const handleSave = () => {
    const updatedUser = { ...user, ...formData };
    localStorage.setItem("user", JSON.stringify(updatedUser)); // Update localStorage
    setUser(updatedUser);
    setIsEditing(false);
    alert("Profile updated!");
  };

  return (
    <div className="profile-container">
      <h1>My Profile</h1>

      {user ? (
        <div className="profile-card">
          <div className="profile-info">
            <label>Name:</label>
            {isEditing ? (
              <input type="text" name="name" value={formData.name} onChange={handleChange} />
            ) : (
              <p>{user.name}</p>
            )}
          </div>

          <div className="profile-info">
            <label>Email:</label>
            <p>{user.email}</p>
          </div>

          <div className="profile-info">
            <label>Role:</label>
            <p className="role">{user.role}</p>
          </div>

          <div className="profile-actions">
            {isEditing ? (
              <>
                <button className="save-btn" onClick={handleSave}>Save</button>
                <button className="cancel-btn" onClick={() => setIsEditing(false)}>Cancel</button>
              </>
            ) : (
              <button className="edit-btn" onClick={() => setIsEditing(true)}>Edit Profile</button>
            )}
          </div>
        </div>
      ) : (
        <p>Loading...</p>
      )}
    </div>
  );
};

export default Profile;
