// src/components/Dashboard.js
import React, { useState , useRef } from 'react';
import './Chat.css';
const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const messagesEndRef = useRef(null);

  // Sample users data - replace with actual user data later
  const users = [
    { id: 1, name: 'Alice Smith', status: 'online' },
    { id: 2, name: 'Bob Johnson', status: 'offline' },
    { id: 3, name: 'Carol White', status: 'online' }
  ];

  // Sample messages - replace with actual message data later
  const sampleMessages = [
    { id: 1, sender: 1, text: 'Hi there!', timestamp: '10:00 AM' },
    { id: 2, sender: 2, text: 'Hello! How are you?', timestamp: '10:02 AM' },
    { id: 3, sender: 1, text: "I'm doing great, thanks!", timestamp: '10:05 AM' }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    const newMsg = {
      id: messages.length + 1,
      sender: 1, // Current user ID
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages([...messages, newMsg]);
    setNewMessage('');
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setMessages(sampleMessages); // Load messages for selected user
  };

  return (
    <div className="chat-container">
      <div className="users-sidebar">
        <h3>Team Members</h3>
        <div className="users-list">
          {users.map(user => (
            <div
              key={user.id}
              className={`user-item ${selectedUser?.id === user.id ? 'selected' : ''}`}
              onClick={() => handleUserSelect(user)}
            >
              <span className={`status-dot ${user.status}`}></span>
              <span className="user-name">{user.name}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="chat-main">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <h3>{selectedUser.name}</h3>
              <span className={`status ${selectedUser.status}`}>
                {selectedUser.status}
              </span>
            </div>
            <div className="messages-container">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`message ${message.sender === 1 ? 'sent' : 'received'}`}
                >
                  <div className="message-content">
                    <p>{message.text}</p>
                    <span className="timestamp">{message.timestamp}</span>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form className="message-input" onSubmit={handleSendMessage}>
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
              />
              <button type="submit">Send</button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <p>Select a user to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
};


export default Chat;