import { defineConfig } from '@neon/config/v1';

export default defineConfig({
  // Declare your Neon services here
  auth: false,
  // Branch policy: per-branch tuning
  branch: ({ isDefault, exists }) =>
    isDefault
      ? // Default branch: no overrides, uses project defaults
        {}
      : !exists
        ? // New non-default branches: auto-expire
          // Run `neon checkout <name>` to create a new branch with these settings
          { ttl: '7d' }
        : // Existing branch: no changes
          {},
});
