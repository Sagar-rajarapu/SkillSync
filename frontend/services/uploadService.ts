import axios from 'axios';

const CHUNK_SIZE = 1024 * 1024; // 1MB

export const uploadFile = async (
  file: File,
  onProgress: (progress: number) => void
) => {
  const chunks = Math.ceil(file.size / CHUNK_SIZE);
  let uploadedChunks = 0;

  try {
    for (let i = 0; i < chunks; i++) {
      const chunk = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      const formData = new FormData();
      formData.append('file', chunk);
      formData.append('chunk_index', i.toString());
      formData.append('total_chunks', chunks.toString());

      await axios.post('/api/v1/resumes/upload-chunk', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const chunkProgress = progressEvent.loaded / (progressEvent.total ?? progressEvent.loaded);
          const totalProgress = ((i + chunkProgress) / chunks) * 100;
          onProgress(Math.min(totalProgress, 99));
        },
      });
      uploadedChunks++;
    }

    if (uploadedChunks === chunks) {
      const response = await axios.post('/api/v1/resumes/complete-upload', {
        filename: file.name,
        total_chunks: chunks,
      });
      onProgress(100);
      return response.data;
    }
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
};
