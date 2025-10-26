import { supabase } from './supabase';

/**
 * Upload a file to Supabase Storage
 * @param bucket The storage bucket name
 * @param path The path within the bucket (usually userId/filename)
 * @param file The file to upload
 * @returns URL of the uploaded file or null if error
 */
export const uploadFile = async (
  bucket: string,
  path: string,
  file: File
): Promise<string | null> => {
  try {
    // Ensure the path is valid
    const fullPath = path.startsWith('/') ? path.substring(1) : path;
    
    // Upload the file
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fullPath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      console.error('Error uploading file:', error);
      return null;
    }

    // Get the public URL
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return publicUrl;
  } catch (error) {
    console.error('Error in uploadFile:', error);
    return null;
  }
};

/**
 * Delete a file from Supabase Storage
 * @param bucket The storage bucket name
 * @param path The path of the file to delete
 * @returns boolean indicating success
 */
export const deleteFile = async (
  bucket: string,
  path: string
): Promise<boolean> => {
  try {
    // Ensure the path is valid
    const fullPath = path.startsWith('/') ? path.substring(1) : path;
    
    // Delete the file
    const { error } = await supabase.storage
      .from(bucket)
      .remove([fullPath]);

    if (error) {
      console.error('Error deleting file:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error in deleteFile:', error);
    return false;
  }
};

/**
 * Get a list of files in a directory
 * @param bucket The storage bucket name
 * @param path The directory path to list
 * @returns Array of file objects or null if error
 */
export const listFiles = async (
  bucket: string,
  path: string
) => {
  try {
    // Ensure the path is valid
    const dirPath = path.startsWith('/') ? path.substring(1) : path;
    
    // List files
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(dirPath);

    if (error) {
      console.error('Error listing files:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in listFiles:', error);
    return null;
  }
}; 