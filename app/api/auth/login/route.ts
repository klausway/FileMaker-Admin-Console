import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password, apiEndpoint } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const apiUrl = apiEndpoint || process.env.NEXT_PUBLIC_API_BASE_URL || 'https://klauslarsen.app';
    const apiBasePath = '/fmi/admin/api/v2';
    const credentials = Buffer.from(`${username}:${password}`).toString('base64');

    try {
      const fullUrl = `${apiUrl}${apiBasePath}/user/auth`;
      console.log('Making login request to:', fullUrl);
      
      const response = await axios.post(
        fullUrl,
        {},
        {
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
          validateStatus: (status) => status < 500, // Don't throw on 4xx errors
        }
      );

      console.log('Login response status:', response.status);
      console.log('Login response headers:', response.headers);
      console.log('Login response data:', JSON.stringify(response.data, null, 2));

      // Check if response is actually JSON
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.includes('application/json')) {
        console.error('Non-JSON response received:', contentType);
        return NextResponse.json(
          {
            error: 'Server returned non-JSON response. The Admin API endpoint may be incorrect.',
            messages: [{ code: 'INVALID_RESPONSE', text: 'Invalid response format from server' }]
          },
          { status: 500 }
        );
      }

      // Return the response as-is, preserving the structure
      return NextResponse.json(response.data, { status: response.status });
    } catch (error: any) {
      console.error('Login API error:', {
        code: error.code,
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });

      if (error.response) {
        // Server responded with error status - return the actual API response
        const apiResponse = error.response.data;
        return NextResponse.json(
          apiResponse || { 
            error: 'Login failed',
            messages: [{ code: String(error.response.status), text: 'Authentication failed' }]
          },
          { status: error.response.status }
        );
      } else if (error.code === 'ECONNABORTED') {
        return NextResponse.json(
          { 
            error: 'Request timeout. Please check if the server is accessible.',
            messages: [{ code: 'TIMEOUT', text: 'Request timeout' }]
          },
          { status: 504 }
        );
      } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        return NextResponse.json(
          { 
            error: 'Cannot connect to server. Please check if the FileMaker Server Admin API is running.',
            messages: [{ code: 'CONNECTION_ERROR', text: 'Cannot connect to server' }]
          },
          { status: 503 }
        );
      } else {
        return NextResponse.json(
          { 
            error: error.message || 'Login failed',
            messages: [{ code: 'UNKNOWN', text: error.message || 'Unknown error occurred' }]
          },
          { status: 500 }
        );
      }
    }
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Invalid request' },
      { status: 400 }
    );
  }
}
