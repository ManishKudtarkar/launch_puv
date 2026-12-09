import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../database/prisma/prisma.service';
import {
  REGISTRATION_FIELDS,
  RegistrationFieldDefinition,
} from './fields/registration-fields.catalog';
import { CreateRegistrationFormDto } from './dto/create-registration-form.dto';
import { UpdateRegistrationFormDto } from './dto/update-registration-form.dto';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Role } from '../../generated/prisma/enums';
import { Prisma } from '../../generated/prisma/client';

@Injectable()
export class RegistrationFormService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Verify that the event exists and belongs to the logged-in Event Admin.
   */
  private async getOwnedEvent(eventId: string, user: AuthenticatedUser) {
    if (user.role !== Role.EVENT_ADMIN) {
      throw new ForbiddenException(
        'Only Event Admins can manage registration forms',
      );
    }

    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        createdById: user.userId,
      },
    });

    if (!event) {
      throw new NotFoundException(
        'Event not found or you do not have access to it',
      );
    }

    return event;
  }

  private validateSelectedFields(
    fields: CreateRegistrationFormDto['selectedFields'],
  ) {
    const fieldMap = new Map<string, RegistrationFieldDefinition>(
      REGISTRATION_FIELDS.map((field) => [field.key, field]),
    );

    const requestedKeys = fields.map((field) => field.key);
    const duplicateKeys = requestedKeys.filter(
      (key, index) => requestedKeys.indexOf(key) !== index,
    );

    if (duplicateKeys.length > 0) {
      throw new BadRequestException(
        `Duplicate fields: ${duplicateKeys.join(', ')}`,
      );
    }

    const optionRequiredTypes = new Set(['RADIO', 'DROPDOWN', 'CHECKBOXES']);

    for (const field of fields) {
      const isCustom = Boolean(field.isCustom || field.key.startsWith('CUSTOM_'));
      if (isCustom) {
        if (!field.label?.trim()) {
          throw new BadRequestException(
            `Custom field ${field.key} must have a label`,
          );
        }
        const typeUpper = (field.inputType || 'TEXT').toUpperCase();
        if (optionRequiredTypes.has(typeUpper)) {
          const cleanOpts = (field.options || []).map((o) => o.trim()).filter(Boolean);
          if (cleanOpts.length === 0) {
            throw new BadRequestException(
              `Custom field "${field.label}" (${typeUpper}) must include at least one option`,
            );
          }
        }
        continue;
      }

      const definition = fieldMap.get(field.key);
      if (!definition) {
        throw new BadRequestException(
          `Invalid registration field: ${field.key}`,
        );
      }

      if (definition.systemMandatory && !field.required) {
        throw new BadRequestException(
          `${field.key} is a system mandatory field and cannot be optional`,
        );
      }
    }
  }

  /**
   * Create a registration form for an Event Admin's own event.
   * Also handles upsert for APPROVED / PUBLISHED events — in those cases the
   * existing live form is updated in-place rather than creating a new DRAFT.
   */
  async create(
    eventId: string,
    dto: CreateRegistrationFormDto,
    user: AuthenticatedUser,
  ) {
    const event = await this.getOwnedEvent(eventId, user);

    const editableStatuses = ['DRAFT', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'PENDING_APPROVAL'];
    if (!editableStatuses.includes(event.status)) {
      throw new ForbiddenException(
        'Registration form cannot be created in the current event status',
      );
    }

    this.validateSelectedFields(dto.selectedFields);

    const mandatoryFields = REGISTRATION_FIELDS.filter(
      (field) => field.systemMandatory,
    ).map((field) => field.key);

    const selectedFields = [
      ...mandatoryFields
        .filter((key) => !dto.selectedFields.some((field) => field.key === key))
        .map((key) => ({
          key,
          required: true,
        })),
      ...dto.selectedFields,
    ];

    // For APPROVED / PUBLISHED events the DRAFT form has already been promoted
    // to PUBLISHED status. Update that live form in-place instead of creating a
    // new DRAFT version (which would be ignored by findPublished / registrations).
    if (event.status === 'APPROVED' || event.status === 'PUBLISHED') {
      const liveForm = await this.prisma.eventRegistrationForm.findFirst({
        where: { eventId },
        orderBy: { version: 'desc' },
      });

      if (liveForm) {
        return this.prisma.eventRegistrationForm.update({
          where: { id: liveForm.id },
          data: {
            mandatoryFields,
            selectedFields: selectedFields as unknown as Prisma.InputJsonValue,
          },
        });
      }

      // No form exists yet — create a published one directly
      return this.prisma.eventRegistrationForm.create({
        data: {
          eventId,
          version: 1,
          mandatoryFields,
          selectedFields: selectedFields as unknown as Prisma.InputJsonValue,
          status: 'PUBLISHED',
        },
      });
    }

    const existingForm = await this.prisma.eventRegistrationForm.findFirst({
      where: {
        eventId,
        status: 'DRAFT',
      },
      orderBy: {
        version: 'desc',
      },
    });

    const nextVersion = existingForm ? existingForm.version + 1 : 1;

    return this.prisma.eventRegistrationForm.create({
      data: {
        eventId,
        version: nextVersion,
        mandatoryFields,
        selectedFields: selectedFields as unknown as Prisma.InputJsonValue,
        status: 'DRAFT',
      },
    });
  }

  /**
   * Get the current draft registration form.
   * Only the Event Admin who owns the event can access it.
   */
  async findByEvent(eventId: string, user: AuthenticatedUser) {
    await this.getOwnedEvent(eventId, user);

    const form = await this.prisma.eventRegistrationForm.findFirst({
      where: {
        eventId,
        status: 'DRAFT',
      },
      orderBy: {
        version: 'desc',
      },
    });

    if (!form) {
      throw new NotFoundException('Registration form not found for this event');
    }

    return form;
  }

  /**
   * Update the current registration form.
   * Allowed for DRAFT, CHANGES_REQUESTED, PENDING_APPROVAL, APPROVED, PUBLISHED.
   */
  async update(
    eventId: string,
    dto: UpdateRegistrationFormDto,
    user: AuthenticatedUser,
  ) {
    const event = await this.getOwnedEvent(eventId, user);

    const editableStatuses = ['DRAFT', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'PENDING_APPROVAL'];
    if (!editableStatuses.includes(event.status)) {
      throw new ForbiddenException(
        'Registration form cannot be edited in the current event status',
      );
    }

    // For APPROVED / PUBLISHED events the form status is 'PUBLISHED'.
    // For DRAFT / CHANGES_REQUESTED / PENDING_APPROVAL the form status is 'DRAFT'.
    // Find whichever form exists (most recent version wins).
    const form = await this.prisma.eventRegistrationForm.findFirst({
      where: { eventId },
      orderBy: { version: 'desc' },
    });

    if (!form) {
      throw new NotFoundException('Registration form not found for this event');
    }

    this.validateSelectedFields(dto.selectedFields);

    const mandatoryFields = REGISTRATION_FIELDS.filter(
      (field) => field.systemMandatory,
    ).map((field) => field.key);

    const selectedFields = [
      ...mandatoryFields
        .filter((key) => !dto.selectedFields.some((field) => field.key === key))
        .map((key) => ({
          key,
          required: true,
        })),
      ...dto.selectedFields,
    ];

    return this.prisma.eventRegistrationForm.update({
      where: {
        id: form.id,
      },
      data: {
        mandatoryFields,
        selectedFields: selectedFields as unknown as Prisma.InputJsonValue,
      },
    });
  }

  /**
   * Public registration form.
   *
   * The event must itself be PUBLISHED.
   */
  async findPublished(eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        status: 'PUBLISHED',
      },
    });

    if (!event) {
      throw new NotFoundException('Published event not found');
    }

    const form = await this.prisma.eventRegistrationForm.findFirst({
      where: {
        eventId,
        status: 'PUBLISHED',
      },
    });

    if (!form) {
      throw new NotFoundException(
        'Published registration form not found for this event',
      );
    }

    return form;
  }
}
