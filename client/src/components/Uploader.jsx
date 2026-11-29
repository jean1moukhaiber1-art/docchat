
import { useState } from 'react';

function Uploader({ onUploaded }) {
  const [status, setStatus] = useState('');

  async function handleFile(e) {
    const file = e.target.files[0];

    if (!file) return;

    setStatus('Uploading your file...');

    const form = new FormData();
    form.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'include',
        body: form
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus(data.error || 'Upload failed.');
        return;
      }

      setStatus(`Loaded "${data.title}" (${data.chars} characters).`);
      onUploaded(data.id);

    } catch (error) {
      setStatus('Could not connect to the server.');
    }
  }

  return (
    <div>
      <h3>Upload your course material</h3>

      <label>
        Choose a PDF or text file:
        <input
          type="file"
          accept=".pdf,.txt,.md"
          onChange={handleFile}
        />
      </label>

      <p>{status}</p>
    </div>
  );
}

export default Uploader;
