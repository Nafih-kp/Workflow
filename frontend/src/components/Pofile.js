import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";
import axios from 'axios';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", role: "" });
  
  // Admin related states
  const [hrCode, setHrCode] = useState("");
  
  // HR related states
  const [employeeCode, setEmployeeCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const fetchHrInviteCode = useCallback(async (admin_id) => {
    try {
      setIsLoading(true);
      console.log("Fetching HR invite code for admin:", admin_id);
      
      const response = await axios.get(
        `http://localhost:5000/api/admin/get-hr-invite/${admin_id}`
      );
      
      console.log("HR invite code response:", response.data);

      if (response.data && response.data.success) {
        // Check if we have inviteCode or invite_code in the response
        const code = response.data.inviteCode || response.data.invite_code;
        if (code) {
          setHrCode(code);
          console.log("HR code set successfully:", code);
        } else {
          console.error("No invite code found in response:", response.data);
        }
      } else {
        console.error("Failed to fetch HR invite code:", response.data);
      }
    } catch (error) {
      console.error("Error fetching HR invite code:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchEmployeeInviteCode = useCallback(async (hr_id) => {
    try {
      setIsLoading(true);
      console.log("Fetching employee invite code for HR:", hr_id);
      
      const response = await axios.get(
        `http://localhost:5000/api/hr/get-employee-invite/${hr_id}`
      );
      
      console.log("Employee invite code response:", response.data);

      if (response.data && response.data.success) {
        // Check if we have inviteCode or invite_code
        const code = response.data.inviteCode || response.data.invite_code;
        if (code) {
          setEmployeeCode(code);
          console.log("Employee code set successfully:", code);
        } else {
          console.error("No invite code found in response:", response.data);
        }
      } else {
        console.error("Failed to fetch employee invite code:", response.data);
      }
    } catch (error) {
      console.error("Error fetching employee invite code:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    console.log("Stored user:", storedUser);
    
    if (storedUser) {
      setUser(storedUser);
      setFormData({ 
        name: storedUser.name, 
        email: storedUser.email, 
        role: storedUser.role 
      });

      if (storedUser.role === "admin") {
        console.log("User is admin, fetching HR invite code");
        fetchHrInviteCode(storedUser.id);
      } else if (storedUser.role === "hr") {
        console.log("User is HR, fetching employee invite code");
        fetchEmployeeInviteCode(storedUser.id);
      }
    } else {
      navigate("/login");
    }
  }, [navigate, fetchHrInviteCode, fetchEmployeeInviteCode]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    const updatedUser = { ...user, ...formData };
    localStorage.setItem("user", JSON.stringify(updatedUser));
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
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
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

          {/* Admin Section */}
          {user.role === "admin" && (
            <div className="hr-access-section">
              <h3>HR Access Management</h3>
              {isLoading ? (
                <p className="loading-code">Loading access code...</p>
              ) : hrCode ? (
                <div className="access-details">
                  <p>HR Access Code: <strong>{hrCode}</strong></p>
                  <p>Share this code with HR personnel during registration.</p>
                </div>
              ) : (
                <p className="no-code">No access code available.</p>
              )}
            </div>
          )}

          {/* HR Section */}
          {user.role === "hr" && (
            <div className="employee-access-section">
              <h3>Employee Access Management</h3>
              {isLoading ? (
                <p className="loading-code">Loading access code...</p>
              ) : employeeCode ? (
                <div className="access-details">
                  <p>Employee Access Code: <strong>{employeeCode}</strong></p>
                  <p>Share this code with employees during registration.</p>
                </div>
              ) : (
                <p className="no-code">No access code available.</p>
              )}
            </div>
          )}

          <div className="profile-actions">
            {isEditing ? (
              <>
                <button className="save-btn" onClick={handleSave}>Save</button>
                <button className="cancel-btn" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="edit-btn" onClick={() => setIsEditing(true)}>
                Edit Profile
              </button>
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