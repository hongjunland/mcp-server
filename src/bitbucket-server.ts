#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';

interface BitbucketConfig {
  username: string;
  appPassword: string;
  workspace: string;
}

class BitbucketMCPServer {
  private server: Server;
  private config: BitbucketConfig;

  constructor() {
    this.server = new Server(
      {
        name: 'bitbucket-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.config = {
      username: process.env.BITBUCKET_USERNAME || '',
      appPassword: process.env.BITBUCKET_APP_PASSWORD || '',
      workspace: process.env.BITBUCKET_WORKSPACE || '',
    };

    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'list_repositories',
            description: '워크스페이스의 저장소 목록을 가져옵니다',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'get_repository',
            description: '특정 저장소의 정보를 가져옵니다',
            inputSchema: {
              type: 'object',
              properties: {
                repo_slug: {
                  type: 'string',
                  description: '저장소 슬러그 (이름)',
                },
              },
              required: ['repo_slug'],
            },
          },
          {
            name: 'list_branches',
            description: '저장소의 브랜치 목록을 가져옵니다',
            inputSchema: {
              type: 'object',
              properties: {
                repo_slug: {
                  type: 'string',
                  description: '저장소 슬러그 (이름)',
                },
              },
              required: ['repo_slug'],
            },
          },
          {
            name: 'get_commits',
            description: '저장소의 커밋 목록을 가져옵니다',
            inputSchema: {
              type: 'object',
              properties: {
                repo_slug: {
                  type: 'string',
                  description: '저장소 슬러그 (이름)',
                },
                branch: {
                  type: 'string',
                  description: '브랜치 이름 (기본값: main)',
                },
                limit: {
                  type: 'number',
                  description: '가져올 커밋 수 (기본값: 10)',
                },
              },
              required: ['repo_slug'],
            },
          },
          {
            name: 'create_branch',
            description: '새 브랜치를 생성합니다',
            inputSchema: {
              type: 'object',
              properties: {
                repo_slug: {
                  type: 'string',
                  description: '저장소 슬러그 (이름)',
                },
                branch_name: {
                  type: 'string',
                  description: '새 브랜치 이름',
                },
                source_branch: {
                  type: 'string',
                  description: '기준 브랜치 (기본값: master)',
                },
              },
              required: ['repo_slug', 'branch_name'],
            },
          },
          {
            name: 'create_pull_request',
            description: '풀 리퀘스트를 생성합니다',
            inputSchema: {
              type: 'object',
              properties: {
                repo_slug: {
                  type: 'string',
                  description: '저장소 슬러그 (이름)',
                },
                title: {
                  type: 'string',
                  description: '풀 리퀘스트 제목',
                },
                description: {
                  type: 'string',
                  description: '풀 리퀘스트 설명',
                },
                source_branch: {
                  type: 'string',
                  description: '소스 브랜치',
                },
                destination_branch: {
                  type: 'string',
                  description: '대상 브랜치 (기본값: master)',
                },
              },
              required: ['repo_slug', 'title', 'source_branch'],
            },
          },
        ] as Tool[],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (!args) {
        return {
          content: [{ type: 'text', text: 'Error: No arguments provided' }],
        };
      }

      try {
        switch (name) {
          case 'list_repositories':
            return await this.listRepositories();
          case 'get_repository':
            return await this.getRepository(args.repo_slug as string);
          case 'list_branches':
            return await this.listBranches(args.repo_slug as string);
          case 'get_commits':
            return await this.getCommits(
              args.repo_slug as string,
              args.branch as string,
              args.limit as number
            );
          case 'create_branch':
            return await this.createBranch(
              args.repo_slug as string,
              args.branch_name as string,
              (args.source_branch as string) || 'master'
            );
          case 'create_pull_request':
            return await this.createPullRequest(
              args.repo_slug as string,
              args.title as string,
              (args.description as string) || '',
              args.source_branch as string,
              (args.destination_branch as string) || 'master'
            );
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
        };
      }
    });
  }

  private async makeRequest(endpoint: string, method: 'GET' | 'POST' = 'GET', data?: any) {
    const url = `https://api.bitbucket.org/2.0${endpoint}`;
    const auth = Buffer.from(`${this.config.username}:${this.config.appPassword}`).toString('base64');

    const response = await axios({
      method,
      url,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      data,
    });
    console.log(12312321)
    return response.data;
  }

  private async listRepositories() {
    const data = await this.makeRequest(`/repositories/${this.config.workspace}`);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data.values.map((repo: any) => ({
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description,
            language: repo.language,
            created_on: repo.created_on,
            updated_on: repo.updated_on,
            size: repo.size,
            is_private: repo.is_private,
          })), null, 2),
        },
      ],
    };
  }

  private async getRepository(repoSlug: string) {
    const data = await this.makeRequest(`/repositories/${this.config.workspace}/${repoSlug}`);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            name: data.name,
            full_name: data.full_name,
            description: data.description,
            language: data.language,
            created_on: data.created_on,
            updated_on: data.updated_on,
            size: data.size,
            is_private: data.is_private,
            clone_links: data.links.clone,
          }, null, 2),
        },
      ],
    };
  }

  private async listBranches(repoSlug: string) {
    const data = await this.makeRequest(`/repositories/${this.config.workspace}/${repoSlug}/refs/branches`);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data.values.map((branch: any) => ({
            name: branch.name,
            target: {
              hash: branch.target.hash,
              date: branch.target.date,
              message: branch.target.message,
              author: branch.target.author?.display_name,
            },
          })), null, 2),
        },
      ],
    };
  }

  private async getCommits(repoSlug: string, branch: string = 'master', limit: number = 10) {
    const data = await this.makeRequest(
      `/repositories/${this.config.workspace}/${repoSlug}/commits/${branch}?pagelen=${limit}`
    );
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data.values.map((commit: any) => ({
            hash: commit.hash,
            date: commit.date,
            message: commit.message,
            author: commit.author?.display_name,
          })), null, 2),
        },
      ],
    };
  }

  private async createBranch(repoSlug: string, branchName: string, sourceBranch: string) {
    // 먼저 소스 브랜치의 최신 커밋 해시를 가져옴
    const sourceBranchData = await this.makeRequest(
      `/repositories/${this.config.workspace}/${repoSlug}/refs/branches/${sourceBranch}`
    );
    
    const data = await this.makeRequest(
      `/repositories/${this.config.workspace}/${repoSlug}/refs/branches`,
      'POST',
      {
        name: branchName,
        target: {
          hash: sourceBranchData.target.hash,
        },
      }
    );
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            name: data.name,
            target: {
              hash: data.target.hash,
              date: data.target.date,
              message: data.target.message,
              author: data.target.author?.display_name,
            },
            created: true,
          }, null, 2),
        },
      ],
    };
  }

  private async createPullRequest(
    repoSlug: string,
    title: string,
    description: string,
    sourceBranch: string,
    destinationBranch: string
  ) {
    const data = await this.makeRequest(
      `/repositories/${this.config.workspace}/${repoSlug}/pullrequests`,
      'POST',
      {
        title,
        description,
        source: {
          branch: {
            name: sourceBranch,
          },
        },
        destination: {
          branch: {
            name: destinationBranch,
          },
        },
      }
    );
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            id: data.id,
            title: data.title,
            description: data.description,
            state: data.state,
            created_on: data.created_on,
            updated_on: data.updated_on,
            source: data.source.branch.name,
            destination: data.destination.branch.name,
            links: data.links.html.href,
          }, null, 2),
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Bitbucket MCP Server running on stdio');
  }
}

const server = new BitbucketMCPServer();
server.run().catch(console.error);