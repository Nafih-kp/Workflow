import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";
import axios from 'axios';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", role: "" });
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  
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

  // Fetch user profile from backend
  const fetchUserProfile = useCallback(async (userId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/Profile/${userId}`);
      
      if (response.data && response.data.success) {
        return response.data.user;
      }
      return null;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  }, []);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    console.log("Stored user:", storedUser);
    
    if (storedUser) {
      // Try to fetch the latest user data from backend
      fetchUserProfile(storedUser.id).then(latestUserData => {
        if (latestUserData) {
          // Update with the latest data from server
          const updatedUser = { ...storedUser, ...latestUserData };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          setUser(updatedUser);
          setFormData({ 
            name: updatedUser.name, 
            email: updatedUser.email, 
            role: updatedUser.role 
          });
        } else {
          // Fallback to stored data if fetch fails
          setUser(storedUser);
          setFormData({ 
            name: storedUser.name, 
            email: storedUser.email, 
            role: storedUser.role 
          });
        }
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
  }, [navigate, fetchHrInviteCode, fetchEmployeeInviteCode, fetchUserProfile]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      setIsUpdating(true);
      setUpdateError("");
      setUpdateSuccess("");
      
      // Validate input
      if (!formData.name.trim()) {
        setUpdateError("Name cannot be empty");
        setIsUpdating(false);
        return;
      }
      
      // Call API to update profile
      const response = await axios.put(
        `http://localhost:5000/api/Profile/update/${user.id}`,
        { name: formData.name }
      );
      
      if (response.data && response.data.success) {
        // Update local state with returned user data
        const updatedUser = response.data.user;
        
        // Update localStorage
        const storedUser = JSON.parse(localStorage.getItem("user"));
        const mergedUser = { ...storedUser, ...updatedUser };
        localStorage.setItem("user", JSON.stringify(mergedUser));
        
        // Update component state
        setUser(mergedUser);
        setIsEditing(false);
        setUpdateSuccess("Profile updated successfully!");
        
        // Clear success message after 3 seconds
        setTimeout(() => setUpdateSuccess(""), 3000);
      } else {
        setUpdateError(response.data?.message || "Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setUpdateError(
        error.response?.data?.message || 
        "An error occurred while updating your profile"
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setUpdateError("");
    // Reset form data to current user data
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role
    });
  };

  if (!user) {
    return (
      <div className="profile-container">
        <h1>My Profile</h1>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <h1>My Profile</h1>
      <div className="profile-card">
        <div className="profile-info">
          <label>Name:</label>
          {isEditing ? (
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className={!formData.name.trim() ? "input-error" : ""}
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

        {updateError && <div className="error-message">{updateError}</div>}
        {updateSuccess && <div className="success-message">{updateSuccess}</div>}

        <div className="profile-actions">
          {isEditing ? (
            <>
              <button 
                className="save-btn" 
                onClick={handleSave} 
                disabled={isUpdating}
              >
                {isUpdating ? "Saving..." : "Save"}
              </button>
              <button 
                className="cancel-btn" 
                onClick={handleCancel}
                disabled={isUpdating}
              >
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
    </div>
  );
};

export default Profile;