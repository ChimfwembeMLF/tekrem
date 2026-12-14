import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Access } from '../../decorators';
import { GithubService } from './github.service';
import { ProjectEntity } from './entities/project.entity';
import { ConnectGithubDto } from './dtos/project-document.dto';

/**
 * Connect a project to a GitHub repository. "Connecting" stores the canonical repo URL on the
 * project and verifies it against the GitHub API (using the configured token when present).
 */
@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class GithubController {
  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projects: Repository<ProjectEntity>,
    private readonly github: GithubService,
  ) {}

  @Get(':id/github')
  @Access('staff')
  @ApiOkResponse({
    description: 'Current GitHub connection status for the project.',
  })
  async status(@Param('id', ParseUUIDPipe) id: string) {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');
    const info = project.repoUrl
      ? await this.github.repoInfo(project.repoUrl)
      : null;
    return {
      repoUrl: project.repoUrl ?? null,
      connected: !!project.repoUrl,
      verified: !!info,
      info,
    };
  }

  @Post(':id/github')
  @Access('staff')
  @ApiOkResponse({
    description: 'Links the repository and returns the verified repo info.',
  })
  async connect(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConnectGithubDto,
  ) {
    const repoUrl = this.github.normalizeUrl(dto.repoUrl);
    if (!repoUrl)
      throw new BadRequestException(
        'Enter a valid GitHub repository, e.g. https://github.com/org/repo',
      );
    const project = await this.projects.findOne({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    const info = await this.github.repoInfo(repoUrl);
    project.repoUrl = repoUrl;
    await this.projects.save(project);
    return { repoUrl, connected: true, verified: !!info, info };
  }

  @Delete(':id/github')
  @Access('staff')
  @ApiOkResponse({
    description: 'Disconnects the repository from the project.',
  })
  async disconnect(@Param('id', ParseUUIDPipe) id: string) {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');
    project.repoUrl = null;
    await this.projects.save(project);
    return { connected: false };
  }
}
