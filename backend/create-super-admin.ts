import { PrismaClient } from './src/generated/prisma/client';
import { PasswordService } from './src/modules/auth/password/password.service';
import { PrismaPg } from '@prisma/adapter-pg';

function getSslConfig(): boolean | { ca: string; rejectUnauthorized: boolean } {
  return false; // For development/migration scripts
}

function createClient(): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    ssl: getSslConfig(),
  });

  return new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 30000,
      timeout: 30000,
    },
  });
}

const prisma = createClient();
const passwordService = new PasswordService();

async function createSuperAdmin() {
  const email = '2503031057093@paruluniversity.ac.in';
  const password = 'thub@123456';
  const fullName = 'SuperAdmin';

  try {
    // Check if super admin already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`✅ User already exists: ${email}`);
      return;
    }

    // Hash password
    const passwordHash = await passwordService.hash(password);

    // Create super admin
    const superAdmin = await prisma.user.create({
      data: {
        email,
        fullName,
        passwordHash,
        role: 'SUPER_ADMIN',
        userType: 'FACULTY',
        status: 'ACTIVE',
        mustChangePassword: true,
      },
    });

    console.log('✅ Super Admin created successfully!');
    console.log(`Email: ${superAdmin.email}`);
    console.log(`Role: ${superAdmin.role}`);
  } catch (error) {
    console.error('❌ Error creating super admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();
