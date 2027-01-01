'use client';

import {
  Container,
  Drawer,
  Navbar,
  NavbarBrand,
  NavbarNav,
  NavbarToggler,
  NavItem,
  NavLink,
} from 'idea-react';
import { action, computed, observable } from 'mobx';
import { observer } from 'mobx-react';
import { ObservedComponent } from 'mobx-react-helper';
import dynamic from 'next/dynamic';

import { Name } from '../models/configuration';
import { createI18nStore, LanguageCode } from '../translation';
import { I18nContext } from './I18nProvider';

const LightSwitch = dynamic(() => import('./LightSwitch'), { ssr: false }),
  LanguageMenu = dynamic(() => import('./LanguageMenu'), { ssr: false }),
  UserMenu = dynamic(() => import('./UserMenu'), { ssr: false });

@observer
export class MainNavigator extends ObservedComponent<
  { language: LanguageCode; username?: string },
  ReturnType<typeof createI18nStore>
> {
  static contextType = I18nContext;

  @observable accessor open = false;

  show = action(() => (this.open = true));

  hide = action(() => (this.open = false));

  @computed
  get links() {
    const { t } = this.observedContext;

    return [
      { href: `/${this.observedProps.language}/article`, label: t('article') },
      {
        href: `/${this.observedProps.language}/component`,
        label: t('component'),
      },
      {
        href: `/${this.observedProps.language}/pagination`,
        label: t('pagination'),
      },
      {
        href: `/${this.observedProps.language}/scroll-list`,
        label: t('scroll_list'),
      },
      {
        target: '_blank',
        href: 'https://github.com/idea2app/ViNext-Bootstrap-ts',
        label: t('source_code'),
      },
    ];
  }

  render() {
    const { t } = this.observedContext,
      { language, username } = this.props,
      { open, links } = this;

    return (
      <Navbar className="fixed-top bg-primary" theme="dark" expand="lg">
        <Container>
          <NavbarBrand href={`/${language}`}>{Name}</NavbarBrand>

          <NavbarToggler expanded={open} aria-label={t('navigation')} onClick={this.show} />

          <Drawer
            className="w-100"
            bodyClassName="d-flex"
            title={Name}
            responsive="lg"
            placement="end"
            open={open}
            onDismiss={this.hide}
          >
            <NavbarNav className="flex-fill">
              {links.map(({ href, label, target }) => (
                <NavItem key={href}>
                  <NavLink href={href} target={target} onClick={this.hide}>
                    {label}
                  </NavLink>
                </NavItem>
              ))}
            </NavbarNav>

            <div className="d-flex gap-3">
              <LightSwitch className="my-3 my-sm-0 mx-sm-3" />
              <LanguageMenu language={language} />
              {username && <UserMenu username={username} language={language} />}
            </div>
          </Drawer>
        </Container>
      </Navbar>
    );
  }
}
