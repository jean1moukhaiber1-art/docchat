
import { useState } from 'react';

function Chat({ documentId }) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!message.trim() || !documentId || loading) return;

    const question = message.trim();

    setMessages((previous) => [
      ...previous,
      { role: 'user', text: question }
    ]);

    setMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: question,
          documentId
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      setMessages((previous) => [
        ...previous,
        { role: 'assistant', text: data.reply }
      ]);

    } catch (error) {
      setMessages((previous) => [
        ...previous,
        { role: 'assistant', text: error.message }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h3>Ask questions about your material</h3>

      <div>
        {messages.map((item, index) => (
          <p key={index}>
            <strong>
              {item.role === 'user' ? 'You: ' : 'DocChat: '}
            </strong>
            {item.text}
          </p>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask a question about your document..."
          disabled={!documentId || loading}
        />

        <button type="submit" disabled={!documentId || loading}>
          {loading ? 'Thinking...' : 'Send'}
        </button>
      </form>
    </div>
  );
}

export default Chat;
