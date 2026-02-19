/**
 * File Upload Service — communicates with the Express backend
 * which uses Firebase Admin SDK to store files in Cloud Storage + Firestore.
 */

const API_BASE = 'http://localhost:5000/api';

/**
 * Upload a file to Firebase via the backend server
 * @param {File} file - The file to upload
 * @param {Function} onProgress - Progress callback (0-100)
 * @returns {Promise<{downloadURL: string, docId: string}>}
 */
export const uploadFileToFirebase = (file, onProgress) => {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/upload`);

    // Track upload progress
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const progress = Math.round((event.loaded / event.total) * 100);
        if (onProgress) onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.success) {
            resolve({
              downloadURL: data.downloadURL,
              docId: data.docId,
              fileName: data.fileName,
              storagePath: data.storagePath,
            });
          } else {
            reject(new Error(data.error || 'Upload failed'));
          }
        } catch (e) {
          reject(new Error('Invalid server response'));
        }
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          reject(new Error(errData.error || `Upload failed (HTTP ${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (HTTP ${xhr.status})`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error — is the backend server running on port 5000?'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    xhr.send(formData);
  });
};

/**
 * Fetch all uploaded files from the backend
 * @returns {Promise<Array>}
 */
export const fetchUploadedFiles = async () => {
  const res = await fetch(`${API_BASE}/files`);
  const data = await res.json();
  if (data.success) return data.files;
  throw new Error(data.error || 'Failed to fetch files');
};

/**
 * Delete a file by its Firestore document ID
 * @param {string} docId
 * @returns {Promise<void>}
 */
export const deleteFile = async (docId) => {
  const res = await fetch(`${API_BASE}/files/${docId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Delete failed');
};

/**
 * Check if backend is running
 * @returns {Promise<boolean>}
 */
export const checkBackendHealth = async () => {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
    const data = await res.json();
    return data.status === 'ok';
  } catch {
    return false;
  }
};
