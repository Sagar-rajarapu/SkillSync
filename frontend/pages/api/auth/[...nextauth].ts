import NextAuth, { AuthOptions } from 'next-auth';
import { JWT } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import apiClient from '../../../src/utils/apiClient';

declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    user: {
      id: string;
      email: string;
      name: string;
      role?: string;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    role?: string;
    accessToken?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role?: string;
    accessToken?: string;
  }
}

interface LoginResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  }
}

interface RegisterResponse {
  id: string;
  email: string;
  name: string;
  role: string;
  access_token: string;
}

const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
        role: { label: "Role", type: "text" }
      },      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            throw new Error('Email and password required');
          }

          // For registration flow
          if (credentials.name && credentials.role) {
            try {
              const { data } = await apiClient.post<RegisterResponse>('/auth/register', {
                email: credentials.email,
                password: credentials.password,
                name: credentials.name,
                role: credentials.role,
                is_active: true
              });

              // After successful registration, automatically log in
              const loginFormData = new URLSearchParams();
              loginFormData.append('username', credentials.email);
              loginFormData.append('password', credentials.password);

              const loginResponse = await apiClient.post<LoginResponse>('/auth/login', loginFormData, {
                headers: {
                  'Content-Type': 'application/x-www-form-urlencoded',
                },
              });

              return {
                id: data.id,
                email: data.email,
                name: data.name,
                role: data.role,
                accessToken: loginResponse.data.access_token
              };
            } catch (error: any) {
              console.error('Registration error:', error.response?.data);
              throw new Error(error.response?.data?.detail || 'Registration failed');
            }
          }

          // For login flow
          const formData = new URLSearchParams();
          formData.append('username', credentials.email);
          formData.append('password', credentials.password);

          const { data } = await apiClient.post<LoginResponse>('/auth/login', formData, {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          });

          return {
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
            role: data.user.role,
            accessToken: data.access_token
          };
        } catch (error: any) {
          const errorMsg = error?.response?.data?.detail || 'Authentication failed';
          console.error('Auth error:', errorMsg);
          throw new Error(errorMsg);
        }
      },
    }),
  ],  callbacks: {
    async jwt({ token, user, account, profile, trigger }) {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.role = user.role;
        token.accessToken = user.accessToken;
      }

      // On subsequent calls, if we have an accessToken, verify it or refresh
      if (token.accessToken) {
        try {
          // Try to verify the token by making a request to /auth/me
          const response = await apiClient.get('/auth/me', {
            headers: {
              Authorization: `Bearer ${token.accessToken}`,
            },
          });
          
          // Update token with latest user data
          if (response.data) {
            token.id = response.data.id;
            token.email = response.data.email;
            token.name = response.data.name;
            token.role = response.data.role;
          }
        } catch (error) {
          // If verification fails, try to refresh the token
          try {
            const refreshResponse = await apiClient.post('/auth/refresh', {}, {
              headers: {
                Authorization: `Bearer ${token.accessToken}`,
              },
            });
            token.accessToken = refreshResponse.data.access_token;
          } catch (refreshError) {
            // If refresh fails, clear the token
            delete token.accessToken;
          }
        }
      }

      return token;
    },

    async session({ session, token }: { session: any; token: JWT }) {
      if (token) {
        session.user = {
          id: token.id as string,
          email: token.email as string,
          name: token.name as string,
          role: token.role as string,
        };
        session.accessToken = token.accessToken;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    newUser: '/register',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
  logger: {
    error: (code, ...message) => {
      console.error(code, message);
    },
    warn: (code, ...message) => {
      console.warn(code, message);
    },
    debug: (code, ...message) => {
      if (process.env.NODE_ENV === 'development') {
        console.debug(code, message);
      }
    },
  },
};

export default NextAuth(authOptions);
