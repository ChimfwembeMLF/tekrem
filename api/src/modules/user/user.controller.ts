import { Body, Controller, Get, Patch, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { NOTIFICATION_CATEGORIES } from '../../constants';
import { PageDto, PageOptionsDto } from '../../common/dtos';
import { Access, CurrentUser, UUIDParam } from '../../decorators';
import { NotificationPrefsDto } from './dtos/notification-prefs.dto';
import { RolesDto, SetRolesDto } from './dtos/roles.dto';
import { SetStatusDto } from './dtos/set-status.dto';
import { UpdateMeDto } from './dtos/update-me.dto';
import { UserDto } from './dtos/user.dto';
import { UserService } from './user.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /** Profiles are readable by any signed-in user (former Supabase profiles policy). */
  @Get()
  async list(@Query() pageOptions: PageOptionsDto): Promise<PageDto<UserDto>> {
    const { data, meta } = await this.userService.list(pageOptions);
    return new PageDto(
      data.map((user) => new UserDto(user)),
      meta,
    );
  }

  @Patch('me')
  @ApiOkResponse({ type: UserDto })
  async updateMe(
    @CurrentUser() user: AccessContext,
    @Body() dto: UpdateMeDto,
  ): Promise<UserDto> {
    return new UserDto(await this.userService.updateMe(user.userId, dto));
  }

  @Get('me/notification-preferences')
  @ApiOkResponse()
  async getNotificationPreferences(@CurrentUser() user: AccessContext) {
    return { preferences: await this.userService.getNotificationPrefs(user.userId) };
  }

  @Patch('me/notification-preferences')
  @ApiOkResponse()
  async setNotificationPreferences(
    @CurrentUser() user: AccessContext,
    @Body() dto: NotificationPrefsDto,
  ) {
    const clean: Record<string, boolean> = {};
    for (const category of NOTIFICATION_CATEGORIES) {
      if (category in dto.preferences) {
        clean[category] = dto.preferences[category] !== false;
      }
    }
    return {
      preferences: await this.userService.setNotificationPrefs(user.userId, clean),
    };
  }

  @Get(':id/roles')
  @ApiOkResponse({ type: RolesDto })
  getRoles(
    @UUIDParam() id: string,
    @CurrentUser() user: AccessContext,
  ): Promise<RolesDto> {
    return this.userService.getRoles(id, user);
  }

  @Put(':id/roles')
  @Access('super_admin')
  @ApiOkResponse({ type: RolesDto })
  setRoles(
    @UUIDParam() id: string,
    @Body() dto: SetRolesDto,
  ): Promise<RolesDto> {
    return this.userService.setRoles(id, dto.roles);
  }

  @Patch(':id/status')
  @Access('super_admin')
  @ApiOkResponse({ type: UserDto })
  async setStatus(
    @UUIDParam() id: string,
    @Body() dto: SetStatusDto,
  ): Promise<UserDto> {
    return new UserDto(await this.userService.setStatus(id, dto));
  }
}
