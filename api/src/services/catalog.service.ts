import type { CatalogFilter, CatalogRepository, ResourceRecord } from '../types.ts';

export class CatalogService {
  private readonly repo: CatalogRepository;

  constructor(repo: CatalogRepository) {
    this.repo = repo;
  }

  async getCatalog(filter?: CatalogFilter): Promise<ResourceRecord[]> {
    await this.repo.ensureSeeded();
    return this.repo.listResources(filter);
  }

  async getResourceById(id: number): Promise<ResourceRecord | null> {
    await this.repo.ensureSeeded();
    return this.repo.findResourceById(id);
  }
}
