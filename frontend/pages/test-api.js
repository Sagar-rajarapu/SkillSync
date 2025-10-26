import { useState, useEffect } from 'react';
import { api } from '../services/api';
import Link from 'next/link';

export default function TestAPI() {
  const [publicApiStatus, setPublicApiStatus] = useState(null);
  const [publicApiError, setPublicApiError] = useState(null);
  
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState(null);

  useEffect(() => {
    // Test the public endpoint
    const checkPublicApi = async () => {
      try {
        const response = await api.get('/public/test');
        setPublicApiStatus(response.data);
        setPublicApiError(null);
      } catch (err) {
        console.error('Error checking public API:', err);
        setPublicApiError(`Failed to connect to public API: ${err.message}`);
      }
    };

    // Test the authenticated endpoint
    const fetchJobs = async () => {
      try {
        setJobsLoading(true);
        const response = await api.get('/test/jobs');
        setJobs(response.data);
        setJobsError(null);
      } catch (err) {
        console.error('Error fetching jobs:', err);
        setJobsError(`Failed to fetch jobs: ${err.message}`);
      } finally {
        setJobsLoading(false);
      }
    };

    checkPublicApi();
    fetchJobs();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">API Connection Test</h1>
      
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-2">Public API Test</h2>
        {publicApiError ? (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4">
            <p>{publicApiError}</p>
          </div>
        ) : publicApiStatus ? (
          <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4">
            <p>✅ Public API is working!</p>
            <pre className="mt-2 text-sm bg-gray-100 p-2 rounded overflow-auto">
              {JSON.stringify(publicApiStatus, null, 2)}
            </pre>
          </div>
        ) : (
          <p>Checking public API status...</p>
        )}
      </div>
      
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-2">Authenticated API Test</h2>
        {jobsLoading && <p>Loading jobs...</p>}
        
        {jobsError && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
            <p>{jobsError}</p>
          </div>
        )}
        
        {!jobsLoading && !jobsError && (
          <>
            <p className="mb-4 text-green-600">✅ Authenticated API connection successful!</p>
            
            <h3 className="text-lg font-semibold mb-2">Jobs Retrieved:</h3>
            <div className="grid gap-4">
              {jobs.map(job => (
                <div key={job.id} className="bg-white shadow rounded p-4">
                  <h3 className="text-lg font-medium">{job.title}</h3>
                  <p className="text-gray-600">{job.company} • {job.location}</p>
                  <p className="text-gray-500 text-sm">Posted: {job.posted_date}</p>
                  <div className="mt-2">
                    <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
                      {job.match_score}% Match
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      
      <div className="mt-8 border-t pt-4">
        <Link href="/">
          <a className="text-blue-600 hover:text-blue-800">← Back to home</a>
        </Link>
      </div>
    </div>
  );
} 