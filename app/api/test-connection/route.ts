import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiEndpoint } = body;
    const apiUrl = apiEndpoint || process.env.NEXT_PUBLIC_API_BASE_URL || 'https://klauslarsen.app';
    const apiBasePath = '/fmi/admin/api/v2';
  
    try {
      const response = await axios.get(`${apiUrl}${apiBasePath}/server/metadata`, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000, // 10 second timeout
        validateStatus: (status) => status < 500, // Don't throw on 4xx errors (401 is expected without auth)
      });
      
      if (response.status === 401) {
        // 401 is expected for metadata without auth, but means server is reachable
        return NextResponse.json({
          success: true,
          status: response.status,
          message: 'Server is accessible (authentication required)',
        });
      }
      
      return NextResponse.json({
        success: true,
        status: response.status,
        message: 'Server is accessible',
      });
    } catch (error: any) {
      let message = 'Cannot connect to server';
      
      if (error.code === 'ECONNABORTED') {
        message = 'Connection timeout. The server is not responding.';
      } else if (error.code === 'ECONNREFUSED') {
        message = 'Connection refused. Please check if the FileMaker Server Admin API is running.';
      } else if (error.code === 'ENOTFOUND') {
        message = 'Server not found. Please check the API URL.';
      } else if (error.message) {
        message = error.message;
      }
      
      return NextResponse.json({
        success: false,
        message,
        apiUrl,
      }, { status: 500 });
    }
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: error.message || 'Invalid request',
    }, { status: 400 });
  }
}
