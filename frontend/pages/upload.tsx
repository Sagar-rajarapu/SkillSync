import { Box, Heading } from '@chakra-ui/react';
import ResumeUpload from '../components/ResumeUpload';

export default function Upload() {
  return (
    <Box>
      <Heading mb={6}>Upload Resume</Heading>
      <ResumeUpload />
    </Box>
  );
}
