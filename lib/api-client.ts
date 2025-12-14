import axios, { AxiosInstance, AxiosError } from 'axios';

export interface ApiResponse<T = any> {
  response: T;
  messages: Array<{
    code: string;
    text: string;
  }>;
}

export interface LoginResponse {
  token: string;
}

export interface ServerMetadata {
  serverName?: string;
  version?: string;
  buildNumber?: string;
}

export interface Database {
  id: number; // Normalized: always a number
  name: string; // Normalized: from filename or name
  path: string; // Normalized: from folder or path
  status: string;
  clients?: number;
  size?: number;
  isEncrypted?: boolean;
  enabledExtPrivileges?: string[] | null;
  // Keep original fields for reference
  filename?: string;
  folder?: string;
  [key: string]: any;
}

export interface Client {
  id: number; // Normalized: always a number
  name: string; // Normalized: from various possible fields
  address?: string;
  status?: string;
  [key: string]: any;
}

export interface Schedule {
  id: number; // Normalized: always a number
  name: string; // Normalized: from various possible fields
  type?: string;
  enabled?: boolean;
  [key: string]: any;
}

export interface LicenseInfo {
  [key: string]: any;
}

export interface SecurityConfig {
  [key: string]: any;
}

export interface GeneralConfig {
  [key: string]: any;
}

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  // ========== Data Normalization ==========
  /**
   * Normalizes a database object from API response to consistent structure
   */
  private normalizeDatabase(db: any): Database {
    return {
      ...db,
      id: typeof db.id === 'string' ? Number(db.id) : (db.id || 0),
      name: db.filename || db.name || db.databaseName || `Database ${db.id || ''}`,
      path: db.folder || db.path || db.filePath || db.databasePath || '',
      // Keep original fields
      filename: db.filename,
      folder: db.folder,
    };
  }

  /**
   * Normalizes a client object from API response to consistent structure
   */
  private normalizeClient(client: any): Client {
    return {
      ...client,
      id: typeof client.id === 'string' ? Number(client.id) : (client.id || 0),
      name: client.name || client.clientName || client.userName || `Client ${client.id || ''}`,
      address: client.address || client.ipaddress || '-',
    };
  }

  /**
   * Normalizes a schedule object from API response to consistent structure
   */
  private normalizeSchedule(schedule: any): Schedule {
    return {
      ...schedule,
      id: typeof schedule.id === 'string' ? Number(schedule.id) : (schedule.id || 0),
      name: schedule.name || schedule.scheduleName || `Schedule ${schedule.id || ''}`,
    };
  }


  constructor(baseURL?: string) {
    // Use Next.js API proxy to avoid CORS issues when in browser
    const isBrowser = typeof window !== 'undefined';
    const savedEndpoint = isBrowser ? localStorage.getItem('fm_api_endpoint') : null;
    const defaultEndpoint = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://klauslarsen.app';
    const apiEndpoint = savedEndpoint || defaultEndpoint;
    const proxyBase = isBrowser ? '/api/proxy' : `${apiEndpoint}/fmi/admin/api/v2`;
    
    this.client = axios.create({
      baseURL: proxyBase,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    this.client.interceptors.request.use((config) => {
      // Always add auth header if token exists
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`;
      }
      // Add API endpoint header if available
      if (typeof window !== 'undefined') {
        const savedEndpoint = localStorage.getItem('fm_api_endpoint');
        if (savedEndpoint) {
          config.headers['X-API-Endpoint'] = savedEndpoint;
        }
      }
      // For FormData uploads, don't set Content-Type (browser will set it with boundary)
      if (config.data instanceof FormData && typeof window !== 'undefined') {
        delete config.headers['Content-Type'];
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiResponse>) => {
        if (error.response?.status === 401) {
          this.setToken(null);
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  setToken(token: string | null) {
    this.token = token;
    if (typeof window !== 'undefined' && token) {
      localStorage.setItem('fm_token', token);
    } else if (typeof window !== 'undefined') {
      localStorage.removeItem('fm_token');
    }
  }

  getToken(): string | null {
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('fm_token');
    }
    return this.token;
  }

  setBaseURL(endpoint: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('fm_api_endpoint', endpoint);
      // Recreate axios client with new base URL
      const proxyBase = '/api/proxy';
      this.client = axios.create({
        baseURL: proxyBase,
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      });
      
      // Re-add interceptors
      this.client.interceptors.request.use((config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        // Add API endpoint header
        if (typeof window !== 'undefined') {
          const savedEndpoint = localStorage.getItem('fm_api_endpoint');
          if (savedEndpoint) {
            config.headers['X-API-Endpoint'] = savedEndpoint;
          }
        }
        if (config.data instanceof FormData && typeof window !== 'undefined') {
          delete config.headers['Content-Type'];
        }
        return config;
      });

      this.client.interceptors.response.use(
        (response) => response,
        (error: AxiosError<ApiResponse>) => {
          if (error.response?.status === 401) {
            this.setToken(null);
            if (typeof window !== 'undefined') {
              window.location.href = '/login';
            }
          }
          return Promise.reject(error);
        }
      );
    }
  }

  initializeToken() {
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('fm_token');
      if (storedToken) {
        this.token = storedToken;
      }
    }
  }


  // ========== Authentication ==========
  async login(username: string, password: string): Promise<ApiResponse<LoginResponse>> {
    const credentials = btoa(`${username}:${password}`);
    const response = await this.client.post<ApiResponse<LoginResponse>>(
      '/user/auth',
      {},
      { headers: { Authorization: `Basic ${credentials}` } }
    );
    if (response.data.response?.token) {
      this.setToken(response.data.response.token);
    }
    return response.data;
  }

  async logout(): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/user/logout');
    this.setToken(null);
    return response.data;
  }

  // ========== Server Management ==========
  async getServerMetadata(): Promise<ApiResponse<ServerMetadata>> {
    const response = await this.client.get<ApiResponse<ServerMetadata>>('/server/metadata');
    return response.data;
  }

  async updateRootAdmin(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/rootadmin', data);
    return response.data;
  }

  async updateServerName(name: string): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/name', { serverName: name });
    return response.data;
  }

  async getServerStatus(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/status');
    return response.data;
  }

  async updateServerStatus(status: string): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/status', { status });
    return response.data;
  }

  async getContactInformation(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/admincontact');
    return response.data;
  }

  async setContactInformation(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/admincontact', data);
    return response.data;
  }

  async getSecurityConfig(): Promise<ApiResponse<SecurityConfig>> {
    const response = await this.client.get<ApiResponse<SecurityConfig>>('/server/config/security');
    return response.data;
  }

  async updateSecurityConfig(config: SecurityConfig): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/config/security', config);
    return response.data;
  }

  async getGeneralConfig(): Promise<ApiResponse<GeneralConfig>> {
    const response = await this.client.get<ApiResponse<GeneralConfig>>('/server/config/general');
    return response.data;
  }

  async updateGeneralConfig(config: GeneralConfig): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/config/general', config);
    return response.data;
  }

  // ========== Admin Roles ==========
  async getAdminRolesList(): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/server/adminrole');
    return response.data;
  }

  async createAdminRole(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/server/adminrole', data);
    return response.data;
  }

  async updateAdminRole(roleId: string, data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/adminrole', { id: Number(roleId), ...data });
    return response.data;
  }

  async deleteAdminRoles(roleIds: string[]): Promise<ApiResponse> {
    const response = await this.client.delete<ApiResponse>('/server/adminrole', { 
      data: { ids: roleIds.map(id => Number(id)) } 
    });
    return response.data;
  }

  // ========== Databases ==========
  async getDatabases(): Promise<ApiResponse<Database[]>> {
    try {
      const response = await this.client.get<ApiResponse<any>>('/databases');
      const apiResponse = response.data; // axios wraps the response in .data
      
      // Handle nested response structure: { response: { databases: [...] }, messages: [...] }
      let databasesArray: any[] = [];
      if (apiResponse?.response) {
        if (Array.isArray(apiResponse.response.databases)) {
          databasesArray = apiResponse.response.databases;
        } else if (Array.isArray(apiResponse.response)) {
          databasesArray = apiResponse.response;
        }
      } else if (Array.isArray(apiResponse)) {
        databasesArray = apiResponse;
      }
      
      const normalizedDatabases = databasesArray.map(db => this.normalizeDatabase(db));
      
      return {
        response: normalizedDatabases,
        messages: apiResponse.messages || [],
      };
    } catch (error: any) {
      console.error('[getDatabases] Error:', error);
      throw error;
    }
  }

  async allDatabaseAction(status: 'OPENED' | 'CLOSED' | 'PAUSED' | 'RESUMED' | 'FLUSHED', force?: boolean): Promise<ApiResponse> {
    const body: any = { status };
    if (force !== undefined) {
      body.force = force;
    }
    const response = await this.client.patch<ApiResponse>('/databases', body);
    return response.data;
  }

  async databaseAction(dbId: number, status: 'OPENED' | 'CLOSED' | 'PAUSED' | 'RESUMED' | 'FLUSHED', options?: {
    key?: string;
    saveKey?: boolean;
    messageText?: string;
    force?: boolean;
  }): Promise<ApiResponse> {
    const body: any = { status };
    if (options) {
      if (options.key !== undefined) body.key = options.key;
      if (options.saveKey !== undefined) body.saveKey = options.saveKey;
      if (options.messageText !== undefined) body.messageText = options.messageText;
      if (options.force !== undefined) body.force = options.force;
    }
    const response = await this.client.patch<ApiResponse>(`/databases/${dbId}`, body);
    return response.data;
  }

  async removeDB(dbId: number): Promise<ApiResponse> {
    const response = await this.client.delete<ApiResponse>(`/databases/${dbId}`);
    return response.data;
  }

  async downloadDB(dbId: number): Promise<Blob> {
    const response = await this.client.get(`/databases/${dbId}`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async uploadDB(file: File, uploadDest: string, options?: {
    EARKey?: string;
    saveEARKey?: boolean;
    openOnServer?: boolean;
  }): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('uploadFile', file);
    formData.append('uploadDest', uploadDest);
    if (options) {
      if (options.EARKey) formData.append('EARKey', options.EARKey);
      if (options.saveEARKey !== undefined) formData.append('saveEARKey', String(options.saveEARKey));
      if (options.openOnServer !== undefined) formData.append('openOnServer', String(options.openOnServer));
    }
    // Don't set Content-Type - browser will set it with boundary for FormData
    const response = await this.client.post<ApiResponse>('/databases/upload', formData);
    return response.data;
  }

  async filterDatabases(filter: string): Promise<ApiResponse<Database[]>> {
    const response = await this.client.get<ApiResponse<Database[]>>(`/databases?filter=${encodeURIComponent(filter)}`);
    return response.data;
  }

  // ========== Client Management ==========
  async getClients(): Promise<ApiResponse<Client[]>> {
    try {
      const response = await this.client.get<ApiResponse<any>>('/clients');
      const apiResponse = response.data; // axios wraps the response in .data
      
      // Handle nested response structure: { response: { clients: [...] }, messages: [...] }
      let clientsArray: any[] = [];
      if (apiResponse?.response) {
        if (Array.isArray(apiResponse.response.clients)) {
          clientsArray = apiResponse.response.clients;
        } else if (Array.isArray(apiResponse.response)) {
          clientsArray = apiResponse.response;
        }
      } else if (Array.isArray(apiResponse)) {
        clientsArray = apiResponse;
      }
      
      const normalizedClients = clientsArray.map(client => this.normalizeClient(client));
      
      return {
        response: normalizedClients,
        messages: apiResponse.messages || [],
      };
    } catch (error: any) {
      console.error('[getClients] Error:', error);
      throw error;
    }
  }

  async sendMessage(clientId: number, messageText: string): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>(`/clients/${clientId}/message`, {
      messageText,
    });
    return response.data;
  }

  async disconnectClient(clientId: number, options?: {
    messageText?: string;
    graceTime?: number;
  }): Promise<ApiResponse> {
    const params = new URLSearchParams();
    if (options?.messageText) params.append('messageText', options.messageText);
    if (options?.graceTime !== undefined) params.append('graceTime', String(options.graceTime));
    const queryString = params.toString();
    const url = queryString ? `/clients/${clientId}?${queryString}` : `/clients/${clientId}`;
    const response = await this.client.delete<ApiResponse>(url);
    return response.data;
  }

  // ========== License ==========
  async getLicenseInfo(): Promise<ApiResponse<LicenseInfo>> {
    const response = await this.client.get<ApiResponse<LicenseInfo>>('/license/info');
    return response.data;
  }

  async importLicense(licensecert: string): Promise<ApiResponse> {
    // licensecert should be base64 encoded value of the whole contents from LicenseCert.fmcert file
    const response = await this.client.patch<ApiResponse>('/license/new', { licensecert });
    return response.data;
  }

  async syncUpLicense(): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/license/syncup', {});
    return response.data;
  }

  // ========== Schedules ==========
  async listSchedules(): Promise<ApiResponse<Schedule[]>> {
    const response = await this.client.get<ApiResponse<any>>('/schedules');
    const apiResponse = response.data; // axios wraps the response in .data
    
    // Handle nested response structure: { response: { schedules: [...] }, messages: [...] }
    let schedulesArray: any[] = [];
    if (apiResponse?.response) {
      if (Array.isArray(apiResponse.response.schedules)) {
        schedulesArray = apiResponse.response.schedules;
      } else if (Array.isArray(apiResponse.response)) {
        schedulesArray = apiResponse.response;
      }
    } else if (Array.isArray(apiResponse)) {
      schedulesArray = apiResponse;
    }
    
    const normalizedSchedules = schedulesArray.map(schedule => this.normalizeSchedule(schedule));
    
    return {
      response: normalizedSchedules,
      messages: apiResponse.messages || [],
    };
  }

  async getSchedule(scheduleId: number): Promise<ApiResponse<Schedule>> {
    const response = await this.client.get<ApiResponse<Schedule>>(`/schedules/${scheduleId}`);
    return response.data;
  }

  async duplicateSchedule(sourceScheduleId: number): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>(`/schedules?source=${sourceScheduleId}`);
    return response.data;
  }

  async createBackupSchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/backup', data);
    return response.data;
  }

  async createFileMakerScriptSchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/fmscript', data);
    return response.data;
  }

  async createMessageSchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/message', data);
    return response.data;
  }

  async createScriptSequenceSchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/scriptsequence', data);
    return response.data;
  }

  async createSystemScriptSchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/systemscript', data);
    return response.data;
  }

  async createVerifySchedule(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/schedules/verify', data);
    return response.data;
  }

  async updateSchedule(scheduleId: number, data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>(`/schedules/${scheduleId}`, data);
    return response.data;
  }

  async deleteSchedule(scheduleId: number | string): Promise<ApiResponse> {
    const response = await this.client.delete<ApiResponse>(`/schedules/${scheduleId}`);
    return response.data;
  }

  // ========== Notifications ==========
  async getFMDAPIUsage(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/fmdapi/usage');
    return response.data;
  }

  async toggleEmailNotifications(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/notifications/email/available', { 
      emailNotification: enabled ? 1 : 0 
    });
    return response.data;
  }

  async getNotificationsConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/notifications/email');
    return response.data;
  }

  async updateNotificationsConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/notifications/email', config);
    return response.data;
  }

  // ========== PHP Configuration ==========
  async getPHPConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/php');
    return response.data;
  }

  async updatePHPConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/php', config);
    return response.data;
  }

  // ========== XML Configuration ==========
  async getXMLConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/xml');
    return response.data;
  }

  async updateXMLConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/xml', config);
    return response.data;
  }

  // ========== ODBC/JDBC Configuration ==========
  async getXDBCConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/xdbc');
    return response.data;
  }

  async updateXDBCConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/xdbc', config);
    return response.data;
  }

  // ========== FileMaker Data API Configuration ==========
  async getFMDAPIConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/fmdapi');
    return response.data;
  }

  async updateFMDAPIConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/fmdapi', config);
    return response.data;
  }

  // ========== OData Configuration ==========
  async getFMODataConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/fmodata');
    return response.data;
  }

  async updateFMODataConfig(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/fmodata', config);
    return response.data;
  }

  // ========== Web Publishing Engine Configuration ==========
  async listWPEConfig(): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/wpe');
    return response.data;
  }

  async getWPEConfig(wpeId: string): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>(`/wpe/${wpeId}`);
    return response.data;
  }

  async updateWPEConfig(wpeId: string, config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>(`/wpe/${wpeId}`, config);
    return response.data;
  }

  async getNginxLoadBalancerURL(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/wpe/nginx/loadbalancer');
    return response.data;
  }

  async setNginxLoadBalancerURL(url: string): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/wpe/nginx/loadbalancer', { url });
    return response.data;
  }

  async getMaxCwpSessionsConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/wpe/maxcwpsessions');
    return response.data;
  }

  async setMaxCwpSessionsConfig(maxSessions: number): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/wpe/maxcwpsessions', { maxSessions });
    return response.data;
  }

  // ========== Backup Configuration ==========
  async toggleProgressiveBackups(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/backup/progressive', { enabled });
    return response.data;
  }

  async cancelBackup(): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/backup/cancel');
    return response.data;
  }

  async toggleAdditionalDBFolder(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/backup/additionaldbfolder', { enabled });
    return response.data;
  }

  async getCurrentFolderSettings(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/folders');
    return response.data;
  }

  async getAdditionalDBFolderPath(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/additionaldbfolder/path');
    return response.data;
  }

  async getAdditionalRCFolderPath(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/additionalrcfolder/path');
    return response.data;
  }

  async getBackupPath(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/path');
    return response.data;
  }

  async setDefaultBackupPath(path: string): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/backup/path', { path });
    return response.data;
  }

  async getProgressiveBackupPath(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/progressive/path');
    return response.data;
  }

  async setProgressiveBackupPath(path: string): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/backup/progressive/path', { path });
    return response.data;
  }

  async getParallelBackup(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/backup/parallel');
    return response.data;
  }

  async setParallelBackup(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/backup/parallel', { enabled });
    return response.data;
  }

  // ========== Server Discovery ==========
  async toggleServerDiscovery(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/discovery', { enabled });
    return response.data;
  }

  // ========== Authenticated Stream ==========
  async getAuthenticatedStream(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/authenticatedstream');
    return response.data;
  }

  async setAuthenticatedStream(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/authenticatedstream', { enabled });
    return response.data;
  }

  // ========== Certificate Revocation ==========
  async getAllowCertRevocationUnknown(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/certrevocation');
    return response.data;
  }

  async setAllowCertRevocationUnknown(allowed: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/certrevocation', { allowed });
    return response.data;
  }

  // ========== IP Restrictions ==========
  async getRestrictIPResponse(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/restrictip');
    return response.data;
  }

  async updateRestrictIPResponse(config: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/restrictip', config);
    return response.data;
  }

  // ========== PKI Public Keys ==========
  async getPKIPublicKeys(): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/server/pki/publickeys');
    return response.data;
  }

  async createPKIPublicKey(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/server/pki/publickeys', data);
    return response.data;
  }

  async updatePKIPublicKey(keyId: string, data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>(`/server/pki/publickeys/${keyId}`, data);
    return response.data;
  }

  async deletePKIPublicKey(keyId: string): Promise<ApiResponse> {
    const response = await this.client.delete<ApiResponse>(`/server/pki/publickeys/${keyId}`);
    return response.data;
  }

  // ========== Persistent Cache ==========
  async getPersistentCache(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/persistentcache');
    return response.data;
  }

  async setPersistentCache(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/persistentcache', { enabled });
    return response.data;
  }

  // ========== Block New Users ==========
  async getBlockNewUsers(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/blocknewusers');
    return response.data;
  }

  async setBlockNewUsers(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/blocknewusers', { enabled });
    return response.data;
  }

  // ========== Certificates ==========
  async createCSR(data: any): Promise<ApiResponse> {
    const response = await this.client.post<ApiResponse>('/server/certificate/csr', data);
    return response.data;
  }

  async getCertificateInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/certificate');
    return response.data;
  }

  async importCertificate(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await this.client.post<ApiResponse>('/server/certificate/import', formData);
    return response.data;
  }

  async importCertFiles(certFile: File, keyFile: File, chainFile?: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('cert', certFile);
    formData.append('key', keyFile);
    if (chainFile) {
      formData.append('chain', chainFile);
    }
    const response = await this.client.post<ApiResponse>('/server/certificate/importfiles', formData);
    return response.data;
  }

  async deleteCertificate(): Promise<ApiResponse> {
    const response = await this.client.delete<ApiResponse>('/server/certificate');
    return response.data;
  }

  // ========== Plugins ==========
  async getPlugins(): Promise<ApiResponse<any[]>> {
    const response = await this.client.get<ApiResponse<any[]>>('/server/plugins');
    return response.data;
  }

  async togglePlugin(pluginName: string, enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>(`/server/plugins/${encodeURIComponent(pluginName)}`, { enabled });
    return response.data;
  }

  async toggleWpeAllowInstallPluginScript(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/wpe/allowinstall', { enabled });
    return response.data;
  }

  async toggleWpePlugins(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/wpe', { enabled });
    return response.data;
  }

  async toggleDbsAllowInstallPluginScript(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/dbs/allowinstall', { enabled });
    return response.data;
  }

  async toggleDbsPlugins(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/dbs', { enabled });
    return response.data;
  }

  async toggleDAPIAllowInstallPluginScript(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/dapi/allowinstall', { enabled });
    return response.data;
  }

  async toggleDAPIPlugins(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/plugins/dapi', { enabled });
    return response.data;
  }

  async getDbsPluginConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/plugins/dbs/config');
    return response.data;
  }

  async getWpePluginConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/plugins/wpe/config');
    return response.data;
  }

  async getDAPIPluginConfig(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/plugins/dapi/config');
    return response.data;
  }

  // ========== External Authentication ==========
  async getExtGroup(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/group');
    return response.data;
  }

  async setExtGroup(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/group', data);
    return response.data;
  }

  // Amazon Provider
  async getAmazonProviderInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/amazon/provider');
    return response.data;
  }

  async setAmazonProvider(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/amazon/provider', data);
    return response.data;
  }

  // Google Provider
  async getGoogleProviderInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/google/provider');
    return response.data;
  }

  async setGoogleProvider(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/google/provider', data);
    return response.data;
  }

  // Microsoft Provider
  async getMSProviderInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/ms/provider');
    return response.data;
  }

  async setMSProvider(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/ms/provider', data);
    return response.data;
  }

  // Custom OAuth Provider
  async getCustomOAuthProviderInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/customoauth/provider');
    return response.data;
  }

  async setCustomOAuthProvider(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/customoauth/provider', data);
    return response.data;
  }

  // Apple ID Provider
  async getAppleIDProviderInfo(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/appleid/provider');
    return response.data;
  }

  async setAppleIDProvider(data: any): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/appleid/provider', data);
    return response.data;
  }

  // Sign-in toggles
  async toggleAdminConsoleSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/adminconsole/signin', { enabled });
    return response.data;
  }

  async getExtServerSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/server/signin');
    return response.data;
  }

  async toggleExtServerSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/server/signin', { enabled });
    return response.data;
  }

  async getAmazonSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/amazon/signin');
    return response.data;
  }

  async toggleAmazonSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/amazon/signin', { enabled });
    return response.data;
  }

  async getGoogleSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/google/signin');
    return response.data;
  }

  async toggleGoogleSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/google/signin', { enabled });
    return response.data;
  }

  async getMSSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/ms/signin');
    return response.data;
  }

  async toggleMSSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/ms/signin', { enabled });
    return response.data;
  }

  async getAppleIDSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/appleid/signin');
    return response.data;
  }

  async toggleAppleIDSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/appleid/signin', { enabled });
    return response.data;
  }

  async getCustomOAuthSignIn(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/externalauth/customoauth/signin');
    return response.data;
  }

  async toggleCustomOAuthSignIn(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/externalauth/customoauth/signin', { enabled });
    return response.data;
  }

  // ========== Session Timeouts ==========
  async getFMProGoSessionTimeout(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/fmprogo/sessiontimeout');
    return response.data;
  }

  async updateFMProGoSessionTimeout(timeout: number): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/fmprogo/sessiontimeout', { timeout });
    return response.data;
  }

  async getWebDSessionTimeout(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/webd/sessiontimeout');
    return response.data;
  }

  async updateWebDSessionTimeout(timeout: number): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/webd/sessiontimeout', { timeout });
    return response.data;
  }

  // ========== HTTPS Tunneling ==========
  async getHTTPSTunneling(): Promise<ApiResponse<any>> {
    const response = await this.client.get<ApiResponse>('/server/httptunneling');
    return response.data;
  }

  async setHTTPSTunneling(enabled: boolean): Promise<ApiResponse> {
    const response = await this.client.patch<ApiResponse>('/server/httptunneling', { enabled });
    return response.data;
  }
}

export const apiClient = new ApiClient();

// Initialize token and API endpoint from localStorage if available
if (typeof window !== 'undefined') {
  apiClient.initializeToken();
  const savedEndpoint = localStorage.getItem('fm_api_endpoint');
  if (savedEndpoint) {
    apiClient.setBaseURL(savedEndpoint);
  }
}
