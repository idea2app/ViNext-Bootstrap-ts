"use client";

import { Image, ImageProps } from "idea-react";
import { observable } from "mobx";
import { observer } from "mobx-react";
import { Component } from "react";

import { loadImage } from "../models/Base";

export interface GitLogoProps extends ImageProps {
  name: string;
}

@observer
export class GitLogo extends Component<GitLogoProps> {
  @observable
  accessor path = "";

  async componentDidMount() {
    const { name } = this.props;
    const topic = name.toLowerCase();

    try {
      const { src } = await loadImage(
        `https://raw.githubusercontent.com/github/explore/master/topics/${topic}/${topic}.png`,
      );
      this.path = src;
    } catch {
      const { src } = await loadImage(`https://github.com/${name}.png`);

      this.path = src;
    }
  }

  render() {
    const { path } = this;
    const { name, ...props } = this.props;

    return path && <Image fluid {...props} src={path} alt={name} />;
  }
}
