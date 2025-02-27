const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Project = sequelize.define('Project', {
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  selectedTeams: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  task: {
    type: DataTypes.STRING,
    allowNull: false
  },
  startDateTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  endDateTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    defaultValue: ''
  },
  formattedDescription: {
    type: DataTypes.TEXT,
    defaultValue: ''
  }
});

module.exports = Project;