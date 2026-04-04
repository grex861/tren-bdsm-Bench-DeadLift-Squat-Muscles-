import React, { useState, useRef, useEffect } from 'react';
import { Container, Form, Button, Spinner } from 'react-bootstrap';

function Chat({ user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const welcomeMessage = {
    sender: 'bot',
    text: `Hey ${user.username}! 💪 I'm your AI fitness trainer. Ask me about:\n\n` +
      '🏋️ **Workouts** — training programs, exercise form\n' +
      '🍽️ **Nutrition** — diet advice, protein intake\n' +
      '😴 **Recovery** — sleep, rest days\n' +
      '💊 **Supplements** — creatine, vitamins\n' +
      '🔥 **Motivation** — when you need that push\n\n' +
      'Try asking: "How much protein do I need?" or "Give me a workout plan"',
  };

  useEffect(() => {
    setMessages([welcomeMessage]);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = { sender: 'user', text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ message: input }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessages((prev) => [...prev, { sender: 'bot', text: data.response }]);
      } else {
        setMessages((prev) => [...prev, { sender: 'bot', text: '⚠️ Sorry, something went wrong. Try again.' }]);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { sender: 'bot', text: '⚠️ Connection error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const renderText = (text) => {
    // Simple markdown-like bold rendering
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <Container className="chat-container">
      <h3 className="text-center mb-3" style={{ color: 'var(--accent)' }}>
        💬 AI Fitness Trainer
      </h3>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.sender}`}>
            <div className="sender">{msg.sender === 'bot' ? '🤖 TREN Coach' : `👤 ${user.username}`}</div>
            <div className="text" style={{ whiteSpace: 'pre-wrap' }}>{renderText(msg.text)}</div>
          </div>
        ))}
        {loading && (
          <div className="chat-message bot">
            <div className="sender">🤖 TREN Coach</div>
            <div className="text">
              <Spinner animation="border" size="sm" /> Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <Form onSubmit={sendMessage} className="chat-input-area">
        <Form.Control
          type="text"
          className="form-control-tren"
          placeholder="Ask your trainer anything..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <Button type="submit" className="btn-tren" disabled={loading || !input.trim()}>
          Send
        </Button>
      </Form>
    </Container>
  );
}

export default Chat;
