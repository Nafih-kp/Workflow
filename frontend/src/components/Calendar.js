import React, { useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css"; // Default calendar styles
import "./Calendar.css"; // Custom styling

const MeetingCalendar = () => {
  const [date, setDate] = useState(new Date());
  const [meetings, setMeetings] = useState({});
  const [meetingText, setMeetingText] = useState("");

  const handleDateChange = (selectedDate) => {
    setDate(selectedDate);
  };

  const scheduleMeeting = () => {
    if (!meetingText.trim()) return;
    const formattedDate = date.toDateString();
    setMeetings((prevMeetings) => ({
      ...prevMeetings,
      [formattedDate]: [...(prevMeetings[formattedDate] || []), meetingText],
    }));
    setMeetingText("");
  };

  return (
    <div className="calendar-container">
      <h2>Schedule a Meeting</h2>
      <Calendar onChange={handleDateChange} value={date} />
      <div className="meeting-form">
        <h3>Selected Date: {date.toDateString()}</h3>
        <input
          type="text"
          placeholder="Enter meeting details"
          value={meetingText}
          onChange={(e) => setMeetingText(e.target.value)}
        />
        <button onClick={scheduleMeeting} className="schedule-button">Schedule</button>
      </div>

      {/* Display Scheduled Meetings */}
      <div className="meeting-list">
        <h3>Scheduled Meetings</h3>
        {Object.keys(meetings).map((day) => (
          <div key={day} className="meeting-day">
            <strong>{day}</strong>
            <ul>
              {meetings[day].map((meeting, index) => (
                <li key={index}>{meeting}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MeetingCalendar;
