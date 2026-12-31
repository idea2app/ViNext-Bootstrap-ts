import { observable } from "mobx";
import { GitRepository } from "mobx-github";

import { loadImage, repositoryStore } from "./Base";

export interface Project extends GitRepository {
  logo?: string;
}

export class ProjectModel {
  @observable
  accessor list: Project[] = [];

  clearList() {
    this.list = [];
    repositoryStore.clear();
  }

  async getList(...names: string[]) {
    for (const name of names) {
      const body = await repositoryStore.getOne(name);

      const logo = await ProjectModel.getLogo(body.owner.login, body.name);
      this.list.push({ ...body, logo });
    }
    return this.list;
  }

  static async getLogo(owner: string, repo: string) {
    repo = repo.toLowerCase();
    try {
      const { src } = await loadImage(
        `https://raw.githubusercontent.com/github/explore/master/topics/${repo}/${repo}.png`,
      );
      return src;
    } catch {
      return `https://github.com/${owner}.png`;
    }
  }
}

export default new ProjectModel();
