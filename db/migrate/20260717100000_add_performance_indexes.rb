class AddPerformanceIndexes < ActiveRecord::Migration[8.1]
  def change
    # Applications: status filter runs every 60s (sidebar badge) + list filter
    add_index :applications, :status

    # Applications: default list sort
    add_index :applications, :created_at

    # Jobs: composite covering the main list query (WHERE status='active' ORDER BY posted_at DESC)
    # allows an index scan in sorted order, eliminating a filesort as row count grows
    add_index :jobs, [:status, :posted_at]

    # Jobs: composite for dashboard group-by (Job.active.group(:source).count) + source filter
    add_index :jobs, [:status, :source]

    # Jobs: cleanup job — marks stale jobs expired by last_synced_at threshold
    add_index :jobs, :last_synced_at

    # Jobs: cleanup job — marks explicitly-expired jobs (partial: most jobs have no expiry date)
    add_index :jobs, :expires_at, where: "expires_at IS NOT NULL"
  end
end
