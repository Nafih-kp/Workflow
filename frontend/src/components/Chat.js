// src/components/Chat.js
/*import React from 'react';
import './Chat.css';

function Chat() {
  return (
    <div className="chat">
      <h2>Chat Interface</h2>
      {}
    </div>
  );
}

export default Chat; // <-- This export is crucial
*/

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Chat.css';

const Chat = ({ projectId, userId, teamLeaderId, isGroupChat, onLogout }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [file, setFile] = useState(null);
  const [chatMembers, setChatMembers] = useState([]);
  const [isAdmin, setIsAdmin] = useState(userId === teamLeaderId);

  // Fetch messages for the chat
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await axios.get('/messages', {
          params: { projectId, isGroupChat, userId, teamLeaderId },
        });
        setMessages(response.data);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };

    fetchMessages();
  }, [projectId, isGroupChat, userId, teamLeaderId]);

  // Fetch chat members (for group chat)
  useEffect(() => {
    if (isGroupChat) {
      const fetchChatMembers = async () => {
        try {
          const response = await axios.get('/chat-members', {
            params: { projectId },
          });
          setChatMembers(response.data);
        } catch (error) {
          console.error('Error fetching chat members:', error);
        }
      };

      fetchChatMembers();
    }
  }, [projectId, isGroupChat]);

  // Send a new message
  const sendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === '' && !file) return;

    const messageData = {
      projectId,
      senderId: userId,
      message: newMessage,
      isGroupChat,
    };

    if (!isGroupChat) {
      messageData.receiverId = teamLeaderId;
    }

    try {
      const response = await axios.post('/send-message', messageData);
      const messageId = response.data.messageId;

      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('messageId', messageId);
        await axios.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      // Refresh messages after sending
      const updatedMessages = await axios.get('/messages', {
        params: { projectId, isGroupChat, userId, teamLeaderId },
      });
      setMessages(updatedMessages.data);

      setNewMessage('');
      setFile(null);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  // Add a member to the group chat (admin only)
  const addMemberToChat = async (memberId) => {
    if (!isAdmin) return;

    try {
      await axios.post('/add-member', { projectId, memberId });
      const updatedMembers = await axios.get('/chat-members', { params: { projectId } });
      setChatMembers(updatedMembers.data);
    } catch (error) {
      console.error('Error adding member:', error);
    }
  };

  return (
    <div className="chat">
      <h2>{isGroupChat ? 'Group Chat' : 'Private Chat'}</h2>
      <button onClick={onLogout}>Logout</button>

      {/* Chat Members (for group chat) */}
      {isGroupChat && (
        <div className="chat-members">
          <h3>Chat Members</h3>
          <ul>
            {chatMembers.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
          {isAdmin && (
            <div className="add-member">
              <input
                type="text"
                placeholder="Enter member ID"
                onBlur={(e) => addMemberToChat(e.target.value)}
              />
              <button>Add Member</button>
            </div>
          )}
        </div>
      )}

      {/* Chat Messages */}
      <div className="messages">
        {messages.map((message) => (
          <div key={message.id} className="message">
            <p>
              <strong>{message.senderId}:</strong> {message.message}
            </p>
            {message.attachments?.map((attachment, index) => (
              <div key={index}>
                {attachment.fileType.startsWith('image') ? (
                  <img src={attachment.fileUrl} alt="attachment" />
                ) : (
                  <a href={attachment.fileUrl} target="_blank" rel="noopener noreferrer">
                    Download File
                  </a>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Message Input Form */}
      <form onSubmit={sendMessage} className="message-form">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
        />
        <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        <button type="submit">Send</button>
      </form>
    </div>
  );
};

export default Chat;