import { describe, expect, it } from 'vite-plus/test';

import {
  CV_PATH,
  DOTFILES_INDEX,
  dotfilePath,
  panelRoute,
  panelTargetId,
  projectPath,
  PROJECTS_INDEX,
  publicNavigation,
  publicPanelRoute,
  RESUME_PATH,
} from '#shared/cv/panel-target';

describe('paths', () => {
  it('names the résumé shell, the résumé page and the two indexes', () => {
    expect(RESUME_PATH).toBe('/tty');
    expect(CV_PATH).toBe('/cv');
    expect(DOTFILES_INDEX).toBe('/dotfiles');
    expect(PROJECTS_INDEX).toBe('/projects');
  });

  it('builds the page of a dotfile and of a project', () => {
    expect(dotfilePath('vscode-settings')).toBe('/dotfiles/vscode-settings');
    expect(projectPath('cue')).toBe('/projects/cue');
  });
});

describe('panelTargetId', () => {
  it('uses the section name as the id by default', () => {
    expect(panelTargetId({ section: 'about' })).toBe('about');
    expect(panelTargetId({ section: 'top' })).toBe('top');
  });

  it('prefixes experience, project and dotfile slugs', () => {
    expect(panelTargetId({ section: 'experience', slug: 'acme' })).toBe('exp-acme');
    expect(panelTargetId({ section: 'projects', slug: 'cue' })).toBe('project-cue');
    expect(panelTargetId({ section: 'dotfiles', slug: 'vscode-settings' })).toBe(
      'dotfile-vscode-settings',
    );
    expect(panelTargetId({ section: 'dotfiles' })).toBe('dotfiles');
  });

  it('ignores slugs on other sections', () => {
    expect(panelTargetId({ section: 'skills', slug: 'frontend' })).toBe('skills');
  });
});

describe('panelRoute', () => {
  it('routes dotfiles and projects to their pages', () => {
    expect(panelRoute({ section: 'dotfiles' })).toBe('/dotfiles');
    expect(panelRoute({ section: 'dotfiles', slug: 'vscode-settings' })).toBe(
      '/dotfiles/vscode-settings',
    );
    expect(panelRoute({ section: 'projects', slug: 'cue' })).toBe('/projects/cue');
  });

  it('routes the project list and the contact section to the home page', () => {
    expect(panelRoute({ section: 'projects' })).toBe('/');
    expect(panelRoute({ section: 'contact' })).toBe('/');
  });

  it('routes career content to the résumé shell', () => {
    for (const section of ['top', 'about', 'experience', 'skills', 'education'] as const)
      expect(panelRoute({ section })).toBe('/tty');
    expect(panelRoute({ section: 'experience', slug: 'acme' })).toBe('/tty');
  });
});

describe('publicPanelRoute', () => {
  it('has no route for the top of the résumé', () => {
    expect(publicPanelRoute({ section: 'top' })).toBeNull();
    expect(publicPanelRoute({ section: 'top', slug: 'acme' })).toBeNull();
  });

  it('opens the home page section of a career target', () => {
    expect(publicPanelRoute({ section: 'about' })).toBe('/#brief');
    expect(publicPanelRoute({ section: 'experience' })).toBe('/#work');
    expect(publicPanelRoute({ section: 'skills' })).toBe('/#skills');
    expect(publicPanelRoute({ section: 'contact' })).toBe('/#contact');
  });

  it('opens the entry of one job on the home page', () => {
    expect(publicPanelRoute({ section: 'experience', slug: 'jack-westin' })).toBe(
      '/#exp-jack-westin',
    );
  });

  it('ignores a slug on a section that has one anchor', () => {
    expect(publicPanelRoute({ section: 'about', slug: 'x' })).toBe('/#brief');
    expect(publicPanelRoute({ section: 'skills', slug: 'frontend' })).toBe('/#skills');
    expect(publicPanelRoute({ section: 'contact', slug: 'x' })).toBe('/#contact');
    expect(publicPanelRoute({ section: 'education', slug: 'x' })).toBe('/cv#education');
  });

  it('opens education on the résumé page', () => {
    expect(publicPanelRoute({ section: 'education' })).toBe('/cv#education');
  });

  it('opens the project index and the page of one project', () => {
    expect(publicPanelRoute({ section: 'projects' })).toBe('/projects');
    expect(publicPanelRoute({ section: 'projects', slug: 'cue' })).toBe('/projects/cue');
  });

  it('opens the dotfiles index and the page of one dotfile', () => {
    expect(publicPanelRoute({ section: 'dotfiles' })).toBe('/dotfiles');
    expect(publicPanelRoute({ section: 'dotfiles', slug: 'vscode-settings' })).toBe(
      '/dotfiles/vscode-settings',
    );
  });
});

describe('publicNavigation', () => {
  it('stays put when the target has no public route', () => {
    expect(publicNavigation({ section: 'top' }, '/')).toBeNull();
    expect(publicNavigation({ section: 'top' }, '/projects/cue')).toBeNull();
  });

  it('stays put when the route is the one already open', () => {
    expect(publicNavigation({ section: 'skills' }, '/#skills')).toBeNull();
    expect(publicNavigation({ section: 'experience', slug: 'acme' }, '/#exp-acme')).toBeNull();
    expect(publicNavigation({ section: 'projects' }, '/projects')).toBeNull();
    expect(publicNavigation({ section: 'projects', slug: 'cue' }, '/projects/cue')).toBeNull();
    expect(publicNavigation({ section: 'dotfiles' }, '/dotfiles')).toBeNull();
    expect(publicNavigation({ section: 'education' }, '/cv#education')).toBeNull();
  });

  it('scrolls the home page when the visitor is on it', () => {
    expect(publicNavigation({ section: 'about' }, '/')).toEqual({
      route: '/#brief',
      samePage: true,
    });
    expect(publicNavigation({ section: 'experience' }, '/')).toEqual({
      route: '/#work',
      samePage: true,
    });
    expect(publicNavigation({ section: 'experience', slug: 'acme' }, '/#work')).toEqual({
      route: '/#exp-acme',
      samePage: true,
    });
    expect(publicNavigation({ section: 'skills' }, '/#contact')).toEqual({
      route: '/#skills',
      samePage: true,
    });
    expect(publicNavigation({ section: 'contact' }, '/#skills')).toEqual({
      route: '/#contact',
      samePage: true,
    });
  });

  it('keeps the page when the open path has a query', () => {
    expect(publicNavigation({ section: 'skills' }, '/?depth=v')).toEqual({
      route: '/#skills',
      samePage: true,
    });
    expect(publicNavigation({ section: 'skills' }, '/?depth=v#work')).toEqual({
      route: '/#skills',
      samePage: true,
    });
  });

  it('lets a command that only browses scroll the open page', () => {
    expect(publicNavigation({ section: 'experience', slug: 'acme' }, '/', 'browse')).toEqual({
      route: '/#exp-acme',
      samePage: true,
    });
  });

  it('keeps a command that only browses on the open page', () => {
    expect(publicNavigation({ section: 'projects' }, '/', 'browse')).toBeNull();
    expect(
      publicNavigation({ section: 'experience', slug: 'acme' }, '/projects', 'browse'),
    ).toBeNull();
    expect(publicNavigation({ section: 'dotfiles', slug: 'zshrc' }, '/#work', 'browse')).toBeNull();
    // The same targets open their page for a command that reads.
    expect(publicNavigation({ section: 'projects' }, '/', 'read')).toEqual({
      route: '/projects',
      samePage: false,
    });
  });

  it('scrolls the résumé page when the visitor is on it', () => {
    expect(publicNavigation({ section: 'education' }, '/cv')).toEqual({
      route: '/cv#education',
      samePage: true,
    });
  });

  it('opens the home page from another page', () => {
    expect(publicNavigation({ section: 'about' }, '/projects/cue')).toEqual({
      route: '/#brief',
      samePage: false,
    });
    expect(publicNavigation({ section: 'experience', slug: 'acme' }, '/dotfiles')).toEqual({
      route: '/#exp-acme',
      samePage: false,
    });
    expect(publicNavigation({ section: 'skills' }, '/cv#education')).toEqual({
      route: '/#skills',
      samePage: false,
    });
    expect(publicNavigation({ section: 'contact' }, '/projects')).toEqual({
      route: '/#contact',
      samePage: false,
    });
  });

  it('opens a project or a dotfile page from another page', () => {
    expect(publicNavigation({ section: 'projects' }, '/')).toEqual({
      route: '/projects',
      samePage: false,
    });
    expect(publicNavigation({ section: 'projects', slug: 'cue' }, '/#work')).toEqual({
      route: '/projects/cue',
      samePage: false,
    });
    expect(publicNavigation({ section: 'projects', slug: 'cue' }, '/projects')).toEqual({
      route: '/projects/cue',
      samePage: false,
    });
    expect(publicNavigation({ section: 'projects' }, '/projects/cue')).toEqual({
      route: '/projects',
      samePage: false,
    });
    expect(publicNavigation({ section: 'dotfiles' }, '/projects/cue')).toEqual({
      route: '/dotfiles',
      samePage: false,
    });
    expect(publicNavigation({ section: 'dotfiles', slug: 'vscode-settings' }, '/dotfiles')).toEqual(
      { route: '/dotfiles/vscode-settings', samePage: false },
    );
  });

  it('opens the résumé page for education from the home page', () => {
    expect(publicNavigation({ section: 'education' }, '/')).toEqual({
      route: '/cv#education',
      samePage: false,
    });
  });
});
