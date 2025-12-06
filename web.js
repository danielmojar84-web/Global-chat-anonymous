// web.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// In-memory messages and users
let messages = [];
let users = {}; // socket.id => {username, number}

// Serve HTML
app.get('/', function(req, res) {
  res.send(
    '<!DOCTYPE html>' +
    '<html>' +
    '<head>' +
    '<title>Global Messenger</title>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<style>' +
    'body{margin:0;font-family:Arial,sans-serif;display:flex;flex-direction:column;height:100vh;background:#121212;color:#fff;}' +
    '#messages{list-style:none;padding:10px;margin:0;flex:1;overflow-y:auto;}' +
    '#messages li{background:#1e1e1e;margin-bottom:5px;padding:8px 12px;border-radius:8px;word-wrap:break-word;animation:fadeIn 0.5s;}' +
    '@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}' +
    '#form{display:flex;padding:10px;background:#1f1f1f;}' +
    '#input{flex:1;padding:10px;border-radius:25px;border:1px solid #333;background:#121212;color:#fff;outline:none;}' +
    '#send{margin-left:8px;padding:10px 16px;border:none;background:#bb86fc;color:#121212;border-radius:25px;font-size:16px;cursor:pointer;}' +
    '@media(max-width:500px){#input{font-size:14px;padding:8px;}#send{font-size:14px;padding:8px 12px;}#messages li{font-size:14px;padding:6px 10px;}}' +
    '</style>' +
    '</head>' +
    '<body>' +
    '<ul id="messages"></ul>' +
    '<form id="form">' +
    '<input id="input" autocomplete="off" placeholder="Type a message..." />' +
    '<button id="send">Send</button>' +
    '</form>' +
    '<script src="/socket.io/socket.io.js"></script>' +
    '<script>' +
    'var socket=io();' +
    'var form=document.getElementById("form");' +
    'var input=document.getElementById("input");' +
    'var messages=document.getElementById("messages");' +
    'var username=localStorage.getItem("anonName");' +
    'if(!username){username="Anonymous"+Math.floor(Math.random()*10000); localStorage.setItem("anonName",username);}' +
    'var userNumber=localStorage.getItem("anonNumber");' +
    'if(!userNumber){userNumber=Math.floor(Math.random()*10000); localStorage.setItem("anonNumber",userNumber);}' +
    'socket.emit("register",{username:username, number:userNumber});' +
    'socket.on("load messages", function(msgs){messages.innerHTML=""; msgs.forEach(addMessage);});' +
    'socket.on("chat message", addMessage);' +
    'function addMessage(msg){var li=document.createElement("li");' +
    'if(msg.private){li.textContent="(PM) "+msg.username+" -> "+msg.to+": "+msg.text;li.style.background="#333";}else{li.textContent=msg.username+": "+msg.text;}' +
    'messages.appendChild(li);messages.scrollTop=messages.scrollHeight;}' +
    'form.addEventListener("submit", function(e){' +
    'e.preventDefault(); if(input.value){' +
    'var text=input.value; var pm=false; var pmTarget=null;' +
    'if(text.startsWith("/pm ")){pm=true;' +
    'var parts=text.split(" "); var targetNumber=parts[1]; var pmMsg=text.split(\'"\')[1] || ""; pmTarget=targetNumber; text=pmMsg;}' +
    'socket.emit("chat message",{username:username,text:text,private:pm,to:pmTarget,userNumber:userNumber});' +
    'input.value="";}});' +
    '</script>' +
    '</body>' +
    '</html>'
  );
});

// Socket.IO logic
io.on('connection', function(socket) {

  // Register user
  socket.on('register', function(data){
    users[socket.id]={username:data.username, number:data.number};
    socket.emit('load messages', messages);
  });

  // Handle messages
  socket.on('chat message', function(msg){
    if(msg.private && msg.to){
      // Find target user socket
      var targetSocketId=null;
      for(var id in users){ if(users[id].number==msg.to){targetSocketId=id; break;} }
      if(targetSocketId){
        var pmMsg={username:msg.username,text:msg.text,private:true,to:msg.to};
        // send to both sender and target only
        socket.emit('chat message',pmMsg);
        io.to(targetSocketId).emit('chat message',pmMsg);
      }
    }else{
      messages.push(msg);
      io.emit('chat message',msg);
    }
  });

  socket.on('disconnect', function(){
    delete users[socket.id];
  });
});

// Start server
var PORT = process.env.PORT || 3000;
server.listen(PORT,function(){console.log('Global messenger running at http://localhost:' + PORT);});
