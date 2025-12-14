'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/store';
import { getErrorMessage } from '@/lib/utils';
import { LogIn, AlertCircle, Info, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';

const loginSchema = z.object({
  apiEndpoint: z.string().optional().refine(
    (val) => !val || z.string().url().safeParse(val).success,
    { message: 'Please enter a valid URL' }
  ),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { setToken, setApiEndpoint } = useAuthStore();
  const { theme, toggleTheme } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);

  useEffect(() => {
    // Load saved API endpoint from localStorage
    const savedEndpoint = localStorage.getItem('fm_api_endpoint');
    if (savedEndpoint) {
      // Set it in the form's default values
      const form = document.querySelector('form');
      if (form) {
        const endpointInput = form.querySelector('[name="apiEndpoint"]') as HTMLInputElement;
        if (endpointInput) {
          endpointInput.value = savedEndpoint;
        }
      }
    }
  }, []);

  const testConnection = async (endpoint?: string) => {
    setTestingConnection(true);
    setConnectionStatus(null);
    setError(null);

    let apiEndpoint = endpoint || (document.querySelector('[name="apiEndpoint"]') as HTMLInputElement)?.value?.trim() || '';
    
    // If no endpoint provided, use default
    if (!apiEndpoint) {
      apiEndpoint = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://klauslarsen.app';
    }
    
    // Clean the endpoint (remove trailing slashes)
    apiEndpoint = apiEndpoint.replace(/\/+$/, '');

    try {
      const response = await fetch('/api/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ apiEndpoint }),
      });

      const result = await response.json();

      if (result.success) {
        setConnectionStatus('success');
        setError(null);
      } else {
        setConnectionStatus('error');
        setError(result.message || 'Connection test failed');
      }
    } catch (err: any) {
      setConnectionStatus('error');
      setError(err.message || 'Connection test failed');
    } finally {
      setTestingConnection(false);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    // Get API endpoint - use provided one or fallback to env/default
    // Clean the endpoint (remove trailing slashes)
    const rawEndpoint = data.apiEndpoint?.trim() || '';
    const apiEndpoint = rawEndpoint || process.env.NEXT_PUBLIC_API_BASE_URL || 'https://klauslarsen.app';
    const cleanEndpoint = apiEndpoint.replace(/\/+$/, ''); // Remove trailing slashes
    
    // Store API endpoint
    localStorage.setItem('fm_api_endpoint', cleanEndpoint);
    setApiEndpoint(cleanEndpoint);

    try {
      console.log('Attempting login for user:', data.username, 'to endpoint:', apiEndpoint);
      
      // Try using Next.js API route first (handles CORS)
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          apiEndpoint,
          username: data.username,
          password: data.password,
        }),
      });

      // Check content type before parsing
      const contentType = response.headers.get('content-type');
      let result;
      
      if (contentType && contentType.includes('application/json')) {
        result = await response.json();
      } else {
        // If not JSON, try to get text
        const text = await response.text();
        console.error('Non-JSON response:', text.substring(0, 200));
        setError(`Server returned unexpected format. Please check if the Admin API endpoint is correct. (Status: ${response.status})`);
        return;
      }
      
      console.log('Login API response:', { status: response.status, result });

      // Check if response has messages array (FileMaker API format)
      if (result.messages && Array.isArray(result.messages)) {
        const successCode = result.messages.find((m: any) => m.code === '0');
        
        if (successCode && result.response?.token) {
          // Success!
          const token = result.response.token;
          console.log('Login successful, token received');
          setToken(token);
          apiClient.setToken(token);
          router.push('/dashboard');
          return;
        } else {
          // Check for error codes in messages
          const errorMessages = result.messages.filter((m: any) => m.code !== '0');
          if (errorMessages.length > 0) {
            const errorMsg = getErrorMessage(errorMessages);
            console.error('Login error from API:', errorMsg);
            
            // Special handling for session limit error
            if (errorMsg.includes('Maximum number of Admin API sessions exceeded') || 
                errorMsg.includes('session') || 
                errorMsg.includes('exceeded')) {
              setError(`${errorMsg}\n\nPlease logout from other sessions or wait a few minutes and try again.`);
            } else {
              setError(errorMsg);
            }
            return;
          }
        }
      }

      // Handle non-200 status codes
      if (!response.ok) {
        // Try to extract error from messages first
        if (result.messages && Array.isArray(result.messages)) {
          const errorMsg = getErrorMessage(result.messages);
          if (errorMsg && errorMsg !== 'An unknown error occurred') {
            setError(errorMsg);
            return;
          }
        }
        
        // Fallback to error field or generic message
        const errorMsg = result.error || result.message || `Login failed (HTTP ${response.status})`;
        console.error('Login failed:', errorMsg);
        setError(errorMsg);
        return;
      }

      // If we get here, the response structure is unexpected
      console.error('Unexpected response structure:', result);
      const errorMsg = getErrorMessage(result.messages);
      setError(errorMsg || 'Login failed. Unexpected response from server.');
      
    } catch (err: any) {
      console.error('Login exception:', err);
      let errorMessage = 'Login failed. Please check your credentials.';
      
      if (err.message) {
        errorMessage = err.message;
      } else if (err.response?.data?.messages) {
        errorMessage = getErrorMessage(err.response.data.messages);
      } else if (err.response?.status === 401) {
        errorMessage = 'Invalid username or password.';
      } else if (err.response?.status === 0 || err.code === 'ERR_NETWORK') {
        errorMessage = 'Cannot connect to server. Please check if the FileMaker Server Admin API is running and accessible.';
      } else if (err.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout. The server is taking too long to respond.';
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 dark:from-gray-900 dark:to-gray-800 transition-colors">
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-lg transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </button>
      </div>
      <div className="max-w-md w-full mx-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 border border-gray-200 dark:border-gray-700">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">FileMaker Admin Console</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">Sign in to manage your server</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label htmlFor="apiEndpoint" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                API Endpoint
              </label>
              <div className="flex gap-2">
                <input
                  {...register('apiEndpoint')}
                  type="text"
                  id="apiEndpoint"
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                  placeholder="https://your-server.com (optional)"
                  defaultValue={typeof window !== 'undefined' ? localStorage.getItem('fm_api_endpoint') || '' : ''}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => {
                    const endpointInput = document.querySelector('[name="apiEndpoint"]') as HTMLInputElement;
                    const endpoint = endpointInput?.value?.trim() || '';
                    testConnection(endpoint || undefined);
                  }}
                  disabled={testingConnection || isLoading}
                  className="px-4 py-2 text-sm bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-800 dark:text-blue-200 rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {testingConnection ? 'Testing...' : 'Test'}
                </button>
              </div>
              {errors.apiEndpoint && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.apiEndpoint.message}</p>
              )}
              {connectionStatus === 'success' && (
                <p className="mt-1 text-xs text-green-700 dark:text-green-400">✓ Connection successful</p>
              )}
              {connectionStatus === 'error' && (
                <p className="mt-1 text-xs text-red-700 dark:text-red-400">✗ Connection failed</p>
              )}
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Enter the base URL of your FileMaker Server (e.g., https://your-server.com)
              </p>
            </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2 text-red-700 dark:text-red-400">
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium">Login Failed</p>
                <p className="text-sm mt-1">{error}</p>
                {error.includes('connect') && (
                  <p className="text-xs mt-2 text-red-600 dark:text-red-400">
                    Make sure the FileMaker Server Admin API is running and the URL is correct.
                  </p>
                )}
              </div>
            </div>
          )}

            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Username
              </label>
              <input
                {...register('username')}
                type="text"
                id="username"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                placeholder="Enter your username"
                disabled={isLoading}
              />
              {errors.username && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <input
                {...register('password')}
                type="password"
                id="password"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
                placeholder="Enter your password"
                disabled={isLoading}
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-primary-600 dark:bg-primary-500 text-white py-2 px-4 rounded-lg hover:bg-primary-700 dark:hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
