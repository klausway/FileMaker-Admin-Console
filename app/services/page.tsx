'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import { Code, Server, Database, Globe2, FileJson } from 'lucide-react';
import Link from 'next/link';

const services = [
  {
    name: 'PHP',
    description: 'Configure PHP/CWP settings',
    href: '/services/php',
    icon: Code,
    color: 'bg-blue-500',
  },
  {
    name: 'XML',
    description: 'Configure XML publishing',
    href: '/services/xml',
    icon: FileJson,
    color: 'bg-green-500',
  },
  {
    name: 'ODBC/JDBC',
    description: 'Configure ODBC/JDBC settings',
    href: '/services/xdbc',
    icon: Database,
    color: 'bg-purple-500',
  },
  {
    name: 'FileMaker Data API',
    description: 'Configure Data API settings',
    href: '/services/fmdapi',
    icon: Server,
    color: 'bg-orange-500',
  },
  {
    name: 'OData',
    description: 'Configure OData settings',
    href: '/services/fmodata',
    icon: Globe2,
    color: 'bg-indigo-500',
  },
];

export default function ServicesPage() {
  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Services</h1>
          <p className="mt-2 text-gray-600">Configure FileMaker Server services</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <Link
              key={service.name}
              href={service.href}
              className="bg-white rounded-lg shadow p-6 border border-gray-200 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center gap-4">
                <div className={`${service.color} p-3 rounded-lg`}>
                  <service.icon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{service.name}</h3>
                  <p className="text-sm text-gray-600">{service.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
