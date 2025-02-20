// src/components/Tasks.js
import React from 'react';

const Tasks = () => {
  const tasks = [
    { id: 1, title: 'Design Homepage', assignedTo: 'Alice', status: 'In Progress', deadline: '2023-12-01' },
    { id: 2, title: 'API Development', assignedTo: 'Bob', status: 'Pending', deadline: '2023-12-05' },
  ];

  return (
    <div className="tasks">
      <h2>Task Management</h2>
      <table className="task-table">
        <thead>
          <tr>
            <th>Task</th>
            <th>Assigned To</th>
            <th>Status</th>
            <th>Deadline</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map(task => (
            <tr key={task.id}>
              <td>{task.title}</td>
              <td>{task.assignedTo}</td>
              <td>{task.status}</td>
              <td>{task.deadline}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Tasks;