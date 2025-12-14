import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import FormData from 'form-data';

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return handleRequest(request, params, 'GET');
}

export async function POST(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return handleRequest(request, params, 'POST');
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return handleRequest(request, params, 'PATCH');
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  return handleRequest(request, params, 'DELETE');
}

async function handleRequest(
  request: NextRequest,
  params: { path: string[] },
  method: string
) {
  try {
    // Validate params
    console.log('Received params:', JSON.stringify(params, null, 2));
    if (!params || !params.path) {
      console.error('Invalid params:', params);
      return NextResponse.json(
        { error: 'Invalid path parameter', params, receivedParams: JSON.stringify(params) },
        { status: 400 }
      );
    }
    
    // Log the full params structure
    console.log('Params structure:', {
      hasParams: !!params,
      hasPath: !!params.path,
      pathType: typeof params.path,
      pathIsArray: Array.isArray(params.path),
      pathValue: params.path,
    });

    // Get API URL from header, query param, or environment
    // Client can send X-API-Endpoint header with the endpoint
    const headerEndpoint = request.headers.get('x-api-endpoint');
    const queryEndpoint = request.nextUrl.searchParams.get('apiEndpoint');
    const apiUrl = headerEndpoint || queryEndpoint || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || 'https://klauslarsen.app';
    const apiBasePath = '/fmi/admin/api/v2';
    
    // Handle path parameter - should be an array
    const pathSegment = Array.isArray(params.path) 
      ? params.path.join('/') 
      : String(params.path);
    
    // Ensure no double slashes
    const cleanPath = pathSegment.startsWith('/') ? pathSegment.slice(1) : pathSegment;
    const fullUrl = `${apiUrl}${apiBasePath}/${cleanPath}`;

    // Get the authorization token from the request
    const authHeader = request.headers.get('authorization');
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (authHeader) {
      headers.Authorization = authHeader;
      console.log('Auth header present:', authHeader.substring(0, 20) + '...');
    } else {
      console.warn('No authorization header found in request');
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const queryString = searchParams.toString();
    const urlWithQuery = queryString ? `${fullUrl}?${queryString}` : fullUrl;
    
    // Validate the URL before making the request
    if (!apiUrl || apiUrl === 'http://localhost:3004' || apiUrl.includes('localhost:3004')) {
      console.error('Invalid API URL detected:', apiUrl);
      return NextResponse.json(
        { error: 'Invalid API URL configuration', apiUrl, envVar: process.env.NEXT_PUBLIC_API_BASE_URL },
        { status: 500 }
      );
    }
    
    console.log('Proxy request:', { 
      method, 
      pathSegment: cleanPath,
      apiUrl,
      fullUrl: urlWithQuery, 
      hasAuth: !!authHeader,
      envVar: process.env.NEXT_PUBLIC_API_BASE_URL,
    });

    let body = null;
    let isFormData = false;
    
    // Only read body for methods that support it
    if (method !== 'GET' && method !== 'DELETE') {
      const contentType = request.headers.get('content-type') || '';
      
      if (contentType.includes('multipart/form-data')) {
        // Handle file uploads - convert Web FormData to Node.js form-data
        isFormData = true;
        const webFormData = await request.formData();
        const nodeFormData = new FormData();
        
        for (const [key, value] of webFormData.entries()) {
          if (value instanceof File) {
            const arrayBuffer = await value.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            nodeFormData.append(key, buffer, {
              filename: value.name,
              contentType: value.type,
            });
          } else {
            nodeFormData.append(key, value as string);
          }
        }
        
        body = nodeFormData;
        // Remove Content-Type header - form-data will set it with boundary
        delete headers['Content-Type'];
        // Merge form-data headers (includes Content-Type with boundary)
        Object.assign(headers, nodeFormData.getHeaders());
      } else if (contentType.includes('application/json')) {
        // Try to parse as JSON
        try {
          const text = await request.text();
          if (text && text.trim()) {
            body = JSON.parse(text);
          }
        } catch (e) {
          console.warn('Failed to parse JSON body:', e);
          // Not JSON, leave body as null
        }
      }
    } else {
      // For GET/DELETE, explicitly set body to undefined
      body = null;
    }

    // For GET and DELETE requests, don't send a body
    const requestConfig: any = {
      method: method.toLowerCase() as any,
      url: urlWithQuery,
      headers,
      timeout: 30000,
      validateStatus: (status) => status < 500,
    };

    // Only include data/body for POST, PATCH, PUT requests
    if (method !== 'GET' && method !== 'DELETE' && body !== null) {
      requestConfig.data = body;
    }

    if (isFormData) {
      requestConfig.maxContentLength = Infinity;
      requestConfig.maxBodyLength = Infinity;
    }

    console.log('Making axios request:', {
      method: requestConfig.method,
      url: requestConfig.url,
      hasData: !!requestConfig.data,
      headers: Object.keys(requestConfig.headers),
    });

    const response = await axios(requestConfig);

    console.log('Proxy response:', {
      status: response.status,
      statusText: response.statusText,
      data: response.data,
      headers: response.headers,
    });

    return NextResponse.json(response.data, { status: response.status });
  } catch (error: any) {
    console.error('API Proxy error:', {
      code: error.code,
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      method: error.config?.method,
      requestHeaders: error.config?.headers,
      apiUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
    });

    if (error.response) {
      // Log the full error response for debugging
      console.error('FileMaker API error response:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers,
      });
      
      return NextResponse.json(
        error.response.data || { error: 'Request failed' },
        { status: error.response.status }
      );
    } else if (error.code === 'ECONNABORTED') {
      return NextResponse.json(
        { error: 'Request timeout' },
        { status: 504 }
      );
    } else {
      return NextResponse.json(
        { error: error.message || 'Request failed' },
        { status: 500 }
      );
    }
  }
}
