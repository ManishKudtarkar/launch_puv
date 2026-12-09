import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { CreateVolunteerDto } from './dto/create-volunteer.dto';
import type { AuthenticatedUser } from '../../auth/types/authenticated-user.type';

@Injectable()
export class VolunteersService {
  constructor(private readonly prisma: PrismaService) {}

  async assignVolunteer(
    eventId: string,
    dto: CreateVolunteerDto,
    currentUser: AuthenticatedUser,
  ) {
    await this.verifyEventAdmin(eventId, currentUser);

    const identifier = dto.identifier.trim();

    // Find student/user by ID, Enrollment No., UG No., or Email (NO name search)
    const targetUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { id: identifier },
          { enrollmentNumber: { equals: identifier, mode: 'insensitive' } },
          { ugNumber: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: identifier, mode: 'insensitive' } },
        ],
      },
    });

    if (!targetUser) {
      throw new NotFoundException(`User with identifier '${identifier}' not found`);
    }

    // Check if already assigned
    const existing = await this.prisma.eventVolunteer.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId: targetUser.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `${targetUser.fullName} (${targetUser.email}) is already assigned as a volunteer for this event.`,
      );
    }

    return this.prisma.eventVolunteer.create({
      data: {
        eventId,
        userId: targetUser.id,
        assignedById: currentUser.userId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            userType: true,
            role: true,
          },
        },
      },
    });
  }

  async searchStudents(
    eventId: string,
    query: string,
    currentUser: AuthenticatedUser,
  ) {
    await this.verifyEventAdmin(eventId, currentUser);
    const q = query.trim();
    if (!q) return [];

    return this.prisma.user.findMany({
      where: {
        OR: [
          { enrollmentNumber: { startsWith: q, mode: 'insensitive' } },
          { enrollmentNumber: { contains: q, mode: 'insensitive' } },
          { ugNumber: { startsWith: q, mode: 'insensitive' } },
          { ugNumber: { contains: q, mode: 'insensitive' } },
          { email: { startsWith: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        enrollmentNumber: true,
        ugNumber: true,
      },
      take: 15,
    });
  }

  async assignVolunteersBatch(
    eventId: string,
    identifiers: string[],
    currentUser: AuthenticatedUser,
  ) {
    await this.verifyEventAdmin(eventId, currentUser);

    const cleaned = Array.from(
      new Set(identifiers.map((s) => s.trim()).filter(Boolean)),
    );

    const added: unknown[] = [];
    const notFound: string[] = [];

    for (const identifier of cleaned) {
      const targetUser = await this.prisma.user.findFirst({
        where: {
          OR: [
            { enrollmentNumber: { equals: identifier, mode: 'insensitive' } },
            { ugNumber: { equals: identifier, mode: 'insensitive' } },
            { email: { equals: identifier, mode: 'insensitive' } },
          ],
        },
      });

      if (!targetUser) {
        notFound.push(identifier);
        continue;
      }

      const existing = await this.prisma.eventVolunteer.findUnique({
        where: {
          eventId_userId: {
            eventId,
            userId: targetUser.id,
          },
        },
      });

      if (existing) {
        continue;
      }

      const created = await this.prisma.eventVolunteer.create({
        data: {
          eventId,
          userId: targetUser.id,
          assignedById: currentUser.userId,
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              userType: true,
              role: true,
            },
          },
        },
      });
      added.push(created);
    }

    return { added, notFound };
  }

  async listVolunteers(eventId: string, currentUser: AuthenticatedUser) {
    // Both Event Admins and Assigned Volunteers can view volunteer list
    const isVolunteer = await this.prisma.eventVolunteer.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId: currentUser.userId,
        },
      },
    });

    if (!isVolunteer && currentUser.role !== 'SUPER_ADMIN') {
      await this.verifyEventAdmin(eventId, currentUser);
    }

    return this.prisma.eventVolunteer.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            userType: true,
            role: true,
          },
        },
        assignedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async removeVolunteer(
    eventId: string,
    volunteerId: string,
    currentUser: AuthenticatedUser,
  ) {
    await this.verifyEventAdmin(eventId, currentUser);

    const volunteer = await this.prisma.eventVolunteer.findFirst({
      where: {
        id: volunteerId,
        eventId,
      },
    });

    if (!volunteer) {
      throw new NotFoundException('Volunteer assignment not found');
    }

    await this.prisma.eventVolunteer.delete({
      where: { id: volunteerId },
    });

    return { message: 'Volunteer removed successfully' };
  }

  async getMyVolunteerEvents(currentUser: AuthenticatedUser) {
    const assignments = await this.prisma.eventVolunteer.findMany({
      where: {
        userId: currentUser.userId,
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            bannerUrl: true,
            eventDate: true,
            startTime: true,
            endTime: true,
            venue: true,
            status: true,
            ticketReleaseMode: true,
            ticketReleaseHours: true,
            ticketReleaseCustomDate: true,
            scannedFieldsConfig: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return assignments.map((a) => a.event);
  }

  private async verifyEventAdmin(eventId: string, user: AuthenticatedUser) {
    if (user.role === 'SUPER_ADMIN') return;

    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        createdById: user.userId,
      },
    });

    if (!event) {
      throw new ForbiddenException(
        'You are not authorized to manage volunteers for this event',
      );
    }
  }
}
