'use strict';

// Hooks and local transcripts use the same tool names. Never attach the
// command line, file path or model-generated description to an observation.
function classifyAntigravityTool(name, args) {
  switch (name) {
    case 'read_file': case 'view_file': case 'view_file_outline': case 'view_code_item':
    case 'read_url_content': case 'view_content_chunk': return 'reading';
    case 'list_dir': case 'grep_search': case 'find_by_name': case 'search_web':
    case 'codebase_search': return 'searching';
    case 'edit_file': case 'write_file': case 'write_to_file': case 'replace_file_content':
    case 'multi_replace_file_content': case 'apply_patch': return 'coding';
    case 'update_focus': case 'update_steps': case 'manage_task': case 'task_boundary': return 'planning';
    case 'run_command': case 'run_shell_command':
      return require('./provider-events.cjs').classifyShell(args?.CommandLine ?? args?.command).activity;
    default: return 'running';
  }
}
module.exports = { classifyAntigravityTool };
