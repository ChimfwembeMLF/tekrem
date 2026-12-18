import {
  Body,
  Controller,
  HttpException,
  Logger,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Access } from '../../decorators';
import { AiCompletionError, AiService } from '../ai/ai.service';
import { GithubService } from './github.service';
import { ProjectEntity } from './entities/project.entity';
import { GenerateProjectDocsDto } from './dtos/project-document.dto';

/**
 * AI-assisted documentation for a project. Generates a starter set of technical pages and a
 * user manual; the caller persists the returned pages via the project-documents CRUD resource.
 */
@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectDocsAiController {
  private readonly logger = new Logger(ProjectDocsAiController.name);

  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projects: Repository<ProjectEntity>,
    private readonly ai: AiService,
    private readonly github: GithubService,
  ) {}

  @Post(':id/doc-set/generate')
  @Access('staff')
  @ApiOkResponse({
    description:
      'A generated documentation set: technical pages and user-manual pages.',
  })
  async generate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GenerateProjectDocsDto,
  ) {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    try {
      // Ground the technical docs in the actual repository when one is linked. Fails soft.
      const repoCtx = await this.github.fetchRepoContext(project.repoUrl);

      const set = await this.ai.draftProjectDocs({
        name: project.name,
        projectType: project.projectType,
        description: project.description,
        repoUrl: project.repoUrl,
        instructions: dto.instructions ?? null,
        repoContext: repoCtx ? this.github.toPromptContext(repoCtx) : null,
      });
      if (!set) {
        const configured = await this.ai.isEnabled();
        throw new ServiceUnavailableException(
          configured
            ? 'The AI provider could not generate the documentation. Check the provider, model and API key under Settings → Integrations, then try again.'
            : 'AI is not configured. Add an AI provider and API key under Settings → Integrations.',
        );
      }
      return { ...set, repo: repoCtx?.repo ?? null };
    } catch (error) {
      if (error instanceof AiCompletionError) {
        // Surface the provider's real reason (bad key, model not allowed, quota, …).
        throw new ServiceUnavailableException(
          `${error.message} — check the provider, model and API key under Settings → Integrations.`,
        );
      }
      if (error instanceof HttpException) throw error;
      // Never return a contentless 500: log and surface the real reason.
      this.logger.error(
        `Doc generation failed for project ${id}: ${String(error)}`,
      );
      throw new ServiceUnavailableException(
        `Documentation generation failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
