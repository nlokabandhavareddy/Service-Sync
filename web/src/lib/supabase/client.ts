import {
  AdminAuditLog,
  ChatMessage,
  Job,
  Vehicle,
  Garage,
  Technician,
  Profile,
  EstimateItem,
  JobEvent,
  JobStatus,
  MediaItem,
  Rating,
  NotificationLog,
  ServiceBay,
  PaymentRecord,
} from '@/types/database';
import {
  INITIAL_GARAGES,
  INITIAL_TECHNICIANS,
  INITIAL_VEHICLES,
  INITIAL_JOBS,
  INITIAL_ESTIMATE_ITEMS,
  INITIAL_JOB_EVENTS,
  INITIAL_MEDIA,
  INITIAL_RATINGS,
  DEMO_PROFILES,
} from '@/lib/mock-data';
import { isRemoteSupabaseConfigured } from './browser';

export { isRemoteSupabaseConfigured };

export const supabase = null;

// ==============================================================================
// SQLite-Backed Reactive Data Store
// Persists all tables to web/data/servicesync.db via /api/sync & /api/upload
// while providing instant cross-tab updates via BroadcastChannel + localStorage.
// ==============================================================================

export interface RealtimePayload<T = unknown> {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: T | null;
  old?: T | null;
}

type RealtimeCallback = (payload: RealtimePayload) => void;

const REALTIME_TABLES = [
  'jobs',
  'estimate_items',
  'media',
  'job_events',
  'ratings',
  'notifications',
  'profiles',
  'vehicles',
  'garages',
  'technicians',
  'service_bays',
  'payments',
  'messages',
  'admin_audit_logs',
] as const;

function generateUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

class ReactiveStore {
  private subscribers: Map<string, Set<RealtimeCallback>> = new Map();
  private broadcastChannel: BroadcastChannel | null = null;
  private localSyncInitialized = false;
  private syncInFlight: Promise<boolean> | null = null;
  private lastSyncVersion = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.broadcastChannel = new BroadcastChannel('servicesync_realtime');
        this.broadcastChannel.onmessage = (
          event: MessageEvent<{ table: string; payload: RealtimePayload }>
        ) => {
          const { table, payload } = event.data;
          this.notifySubscribers(table, payload);
        };
      } catch {
        // Fallback for environments where BroadcastChannel is not supported
      }

      if (this.isLocalHttpSyncAvailable()) {
        void this.initLocalServerSync();
      }
    }
  }

  public clearLocalCache(): void {
    if (typeof window === 'undefined') return;
    const keysToClear = [
      'servicesync_garages',
      'servicesync_technicians',
      'servicesync_profiles',
      'servicesync_vehicles',
      'servicesync_jobs',
      'servicesync_estimate_items',
      'servicesync_media',
      'servicesync_job_events',
      'servicesync_ratings',
      'servicesync_notifications',
      'servicesync_service_bays',
      'servicesync_payments',
      'servicesync_messages',
      'servicesync_admin_audit_logs',
    ];
    keysToClear.forEach((k) => localStorage.removeItem(k));
    this.lastSyncVersion = 0;
    REALTIME_TABLES.forEach((t) => {
      this.notifySubscribers(t, { eventType: 'UPDATE', new: null });
    });
  }

  private isLocalHttpSyncAvailable(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.fetch === 'function' &&
      Boolean(window.location?.protocol?.startsWith('http'))
    );
  }

  private applyServerSnapshot(snapshot: {
    version: number;
    garages?: Garage[];
    technicians?: Technician[];
    profiles?: Profile[];
    vehicles?: Vehicle[];
    jobs?: Job[];
    estimate_items?: EstimateItem[];
    media?: MediaItem[];
    job_events?: JobEvent[];
    ratings?: Rating[];
    notifications?: NotificationLog[];
    service_bays?: ServiceBay[];
    payments?: PaymentRecord[];
    messages?: ChatMessage[];
    admin_audit_logs?: AdminAuditLog[];
  }) {
    if (snapshot.version === this.lastSyncVersion && this.lastSyncVersion !== 0) {
      return;
    }
    this.lastSyncVersion = snapshot.version;
    if (snapshot.garages) this.setItem('garages', snapshot.garages);
    if (snapshot.technicians) this.setItem('technicians', snapshot.technicians);
    if (snapshot.profiles) this.setItem('profiles', snapshot.profiles);
    if (snapshot.vehicles) this.setItem('vehicles', snapshot.vehicles);
    if (snapshot.jobs) this.setItem('jobs', snapshot.jobs);
    if (snapshot.estimate_items) this.setItem('estimate_items', snapshot.estimate_items);
    if (snapshot.media) this.setItem('media', snapshot.media);
    if (snapshot.job_events) this.setItem('job_events', snapshot.job_events);
    if (snapshot.ratings) this.setItem('ratings', snapshot.ratings);
    if (snapshot.notifications) this.setItem('notifications', snapshot.notifications);
    if (snapshot.service_bays) this.setItem('service_bays', snapshot.service_bays);
    if (snapshot.payments) this.setItem('payments', snapshot.payments);
    if (snapshot.messages) this.setItem('messages', snapshot.messages);
    if (snapshot.admin_audit_logs) this.setItem('admin_audit_logs', snapshot.admin_audit_logs);

    REALTIME_TABLES.forEach((t) => {
      this.notifySubscribers(t, { eventType: 'UPDATE', new: null });
    });
  }

  private async initLocalServerSync() {
    if (this.localSyncInitialized) return;
    this.localSyncInitialized = true;
    await this.pollLocalSync(true);

    setInterval(() => {
      void this.pollLocalSync(false);
    }, 2500);
  }

  private async pollLocalSync(forceFull: boolean) {
    if (!this.isLocalHttpSyncAvailable()) return;
    try {
      const qs = forceFull || this.lastSyncVersion === 0 ? '' : `?version=${this.lastSyncVersion}`;
      const res = await fetch(`/api/sync${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        changed?: boolean;
        version: number;
      } & Record<string, unknown>;
      if (data.changed) {
        this.applyServerSnapshot(data as Parameters<ReactiveStore['applyServerSnapshot']>[0]);
      }
    } catch {
      // Ignore transient poll errors
    }
  }

  private async pushLocalSyncAsync(
    action: string,
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; error?: string }> {
    if (!this.isLocalHttpSyncAvailable()) return { ok: true };
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        snapshot?: Parameters<ReactiveStore['applyServerSnapshot']>[0];
      };
      if (data.snapshot) {
        this.lastSyncVersion = 0;
        this.applyServerSnapshot(data.snapshot);
      }
      return { ok: Boolean(res.ok && data.ok !== false), error: data.error };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sync error' };
    }
  }

  private pushLocalSync(action: string, payload: Record<string, unknown>) {
    void this.pushLocalSyncAsync(action, payload);
  }

  public async syncFromRemote(): Promise<boolean> {
    if (!this.isLocalHttpSyncAvailable()) return false;
    if (this.syncInFlight) return this.syncInFlight;
    this.syncInFlight = (async () => {
      await this.pollLocalSync(true);
      return true;
    })();
    try {
      return await this.syncInFlight;
    } finally {
      this.syncInFlight = null;
    }
  }

  private getItem<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') {
      return JSON.parse(JSON.stringify(fallback)) as T;
    }
    try {
      const stored = localStorage.getItem(`servicesync_${key}`);
      return stored
        ? (JSON.parse(stored) as T)
        : (JSON.parse(JSON.stringify(fallback)) as T);
    } catch {
      return JSON.parse(JSON.stringify(fallback)) as T;
    }
  }

  private setItem<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`servicesync_${key}`, JSON.stringify(value));
    } catch (err) {
      console.error('LocalStorage save failed', err);
    }
  }

  private notifySubscribers(table: string, payload: RealtimePayload) {
    const callbacks = this.subscribers.get(table);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          console.error('Subscriber notification error', err);
        }
      });
    }
  }

  private broadcast(table: string, payload: RealtimePayload) {
    this.notifySubscribers(table, payload);
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({ table, payload });
      } catch {
        // Ignore cross-tab channel post failures
      }
    }
  }

  public subscribe(table: string, callback: RealtimeCallback): () => void {
    if (!this.subscribers.has(table)) {
      this.subscribers.set(table, new Set());
    }
    this.subscribers.get(table)!.add(callback);

    return () => {
      this.subscribers.get(table)?.delete(callback);
    };
  }

  // Garages
  public getGarages(): Garage[] {
    return this.getItem<Garage[]>('garages', INITIAL_GARAGES);
  }

  // Technicians
  public getTechnicians(garageId?: string): Technician[] {
    const techs = this.getItem<Technician[]>('technicians', INITIAL_TECHNICIANS);
    return garageId ? techs.filter((t) => t.garage_id === garageId) : techs;
  }

  // Vehicles
  public getVehicles(customerId?: string): Vehicle[] {
    const vehicles = this.getItem<Vehicle[]>('vehicles', INITIAL_VEHICLES);
    return customerId ? vehicles.filter((v) => v.customer_id === customerId) : vehicles;
  }

  public addVehicle(vehicle: Omit<Vehicle, 'id' | 'created_at'>): Vehicle {
    const list = this.getVehicles();
    const newVehicle: Vehicle = {
      ...vehicle,
      id: generateUuid(),
      created_at: new Date().toISOString(),
    };
    list.unshift(newVehicle);
    this.setItem('vehicles', list);
    this.pushLocalSync('add_vehicle', { vehicle: newVehicle });
    this.broadcast('vehicles', { eventType: 'INSERT', new: newVehicle });
    return newVehicle;
  }

  public async updateVehicle(
    vehicleId: string,
    updates: Partial<Omit<Vehicle, 'id' | 'customer_id' | 'created_at'>>
  ): Promise<{ success: boolean; error?: string }> {
    const list = this.getVehicles();
    const idx = list.findIndex((v) => v.id === vehicleId);
    if (idx === -1) return { success: false, error: 'Vehicle not found' };
    list[idx] = { ...list[idx], ...updates };
    this.setItem('vehicles', list);
    const res = await this.pushLocalSyncAsync('update_vehicle', { vehicleId, updates });
    this.broadcast('vehicles', { eventType: 'UPDATE', new: list[idx] });
    return { success: res.ok, error: res.error };
  }

  public deleteVehicle(vehicleId: string): boolean {
    const list = this.getVehicles();
    const next = list.filter((v) => v.id !== vehicleId);
    if (next.length === list.length) return false;
    this.setItem('vehicles', next);
    this.pushLocalSync('delete_vehicle', { vehicleId });
    this.broadcast('vehicles', { eventType: 'DELETE', old: { id: vehicleId }, new: null });
    return true;
  }

  // Profiles
  public getProfiles(): Profile[] {
    return this.getItem<Profile[]>('profiles', DEMO_PROFILES);
  }

  // Jobs
  public getJobs(): Job[] {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const vehicles = this.getVehicles();
    const garages = this.getGarages();
    const technicians = this.getTechnicians();
    const profiles = this.getProfiles();
    const estimateItems = this.getEstimateItems();
    const events = this.getJobEvents();
    const media = this.getMedia();
    const ratings = this.getRatings();

    return jobs.map((job) => ({
      ...job,
      vehicle: vehicles.find((v) => v.id === job.vehicle_id),
      garage: garages.find((g) => g.id === job.garage_id),
      technician: technicians.find((t) => t.id === job.technician_id),
      customer: profiles.find((p) => p.id === job.customer_id),
      estimate_items: estimateItems.filter((ei) => ei.job_id === job.id),
      events: events.filter((e) => e.job_id === job.id),
      media: media.filter((m) => m.job_id === job.id),
      rating: ratings.find((r) => r.job_id === job.id),
    }));
  }

  public getJobById(id: string): Job | undefined {
    return this.getJobs().find((j) => j.id === id);
  }

  public createJob(jobData: {
    customer_id: string;
    vehicle_id: string;
    garage_id: string;
    technician_id?: string;
    bay_number: string;
    intake_mileage?: number;
    customer_concern?: string;
    current_stage_notes?: string;
    actor_name?: string;
  }): Job {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const jobNumber = `SS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newJob: Job = {
      id: generateUuid(),
      job_number: jobNumber,
      customer_id: jobData.customer_id,
      vehicle_id: jobData.vehicle_id,
      garage_id: jobData.garage_id,
      technician_id: jobData.technician_id,
      bay_number: jobData.bay_number,
      status: 'checked_in',
      intake_mileage: jobData.intake_mileage,
      customer_concern: jobData.customer_concern,
      current_stage_notes:
        jobData.current_stage_notes || 'Vehicle checked in and ready for technician inspection.',
      total_estimate: 0,
      total_actual: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    this.setItem('jobs', jobs);

    const initEvt = this.addJobEvent({
      job_id: newJob.id,
      actor_name: jobData.actor_name || 'ServiceSync Intake',
      event_type: 'status_change',
      title: 'Vehicle Checked In',
      description: `Job Card ${newJob.job_number} created. Assigned to ${newJob.bay_number}.`,
      metadata: { status: 'checked_in' },
    });

    this.pushLocalSync('create_job', { job: newJob, event: initEvt });

    const hydrated = this.getJobById(newJob.id)!;
    this.notifyCustomerForJob(
      hydrated,
      'Vehicle Checked In',
      `Your ${hydrated.vehicle?.make || 'vehicle'} (${newJob.job_number}) is checked in at ${newJob.bay_number}.`
    );

    this.broadcast('jobs', { eventType: 'INSERT', new: newJob });
    return hydrated;
  }

  public updateJobStatus(
    jobId: string,
    newStatus: JobStatus,
    notes?: string,
    actorName?: string
  ): { success: boolean; error?: string; job?: Job } {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const index = jobs.findIndex((j) => j.id === jobId);

    if (index === -1) {
      return { success: false, error: 'Job not found' };
    }

    const currentJob = jobs[index];

    if (newStatus === 'in_progress' && currentJob.status !== 'in_progress') {
      const items = this.getEstimateItems(jobId);
      const pendingItems = items.filter((item) => item.status === 'pending');

      if (pendingItems.length > 0) {
        return {
          success: false,
          error: `Cannot start repair. There are ${pendingItems.length} estimate item(s) pending customer authorization!`,
        };
      }
    }

    let computedActual = currentJob.total_actual;
    if (newStatus === 'ready' || newStatus === 'completed') {
      const approvedSum = this.getEstimateItems(jobId)
        .filter((item) => item.status === 'approved')
        .reduce((sum, item) => sum + item.total_cost, 0);
      computedActual = approvedSum;
    }

    const updatedJob: Job = {
      ...currentJob,
      status: newStatus,
      total_actual: computedActual,
      current_stage_notes: notes !== undefined ? notes : currentJob.current_stage_notes,
      updated_at: new Date().toISOString(),
    };

    jobs[index] = updatedJob;
    this.setItem('jobs', jobs);

    const statusTitles: Record<JobStatus, string> = {
      checked_in: 'Vehicle Checked In',
      inspection: 'Inspection Started',
      awaiting_approval: 'Awaiting Estimate Approval',
      in_progress: 'Repair Commenced',
      quality_check: 'Quality Check & Road Test',
      ready: 'Service Complete - Ready for Pickup',
      completed: 'Archived to Vehicle Vault',
      cancelled: 'Service Cancelled',
    };

    const statusEvt = this.addJobEvent({
      job_id: jobId,
      actor_name: actorName || 'Shop Floor',
      event_type: 'status_change',
      title: statusTitles[newStatus] || `Stage updated to ${newStatus}`,
      description: notes || `Job status advanced to ${newStatus}.`,
      metadata: { old_status: currentJob.status, new_status: newStatus },
    });

    this.pushLocalSync('update_job_status', {
      jobId,
      newStatus,
      notes,
      actorName: actorName || 'Shop Floor',
      event: statusEvt,
    });

    const hydrated = this.getJobById(jobId);
    if (
      hydrated &&
      (newStatus === 'awaiting_approval' || newStatus === 'ready' || newStatus === 'completed')
    ) {
      const msgMap: Record<string, string> = {
        awaiting_approval: `Pre-work estimate for ${hydrated.job_number} is ready for your approval.`,
        ready: `${hydrated.vehicle?.make || 'Your vehicle'} (${hydrated.job_number}) is ready for pickup! Receipt total: $${computedActual.toFixed(2)}.`,
        completed: `Service ${hydrated.job_number} is archived in your Vehicle History Vault.`,
      };
      this.notifyCustomerForJob(hydrated, statusTitles[newStatus], msgMap[newStatus]);
    }

    this.broadcast('jobs', { eventType: 'UPDATE', new: updatedJob, old: currentJob });
    return { success: true, job: hydrated };
  }

  public updateJobBay(jobId: string, bayNumber: string, actorName?: string): Job | undefined {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const index = jobs.findIndex((j) => j.id === jobId);
    if (index === -1) return undefined;

    const oldBay = jobs[index].bay_number;
    jobs[index].bay_number = bayNumber;
    jobs[index].updated_at = new Date().toISOString();
    this.setItem('jobs', jobs);

    const bayEvt = this.addJobEvent({
      job_id: jobId,
      actor_name: actorName || 'Floor Manager',
      event_type: 'note_added',
      title: 'Bay Reassigned',
      description: `Moved from ${oldBay} to ${bayNumber}.`,
    });

    this.pushLocalSync('update_job_bay', { jobId, bayNumber, event: bayEvt });

    this.broadcast('jobs', { eventType: 'UPDATE', new: jobs[index] });
    return this.getJobById(jobId);
  }

  // Estimate Items
  public getEstimateItems(jobId?: string): EstimateItem[] {
    const items = this.getItem<EstimateItem[]>('estimate_items', INITIAL_ESTIMATE_ITEMS);
    return jobId ? items.filter((i) => i.job_id === jobId) : items;
  }

  public addEstimateItem(
    item: Omit<EstimateItem, 'id' | 'status' | 'created_at'>,
    actorName?: string
  ): EstimateItem {
    const items = this.getItem<EstimateItem[]>('estimate_items', INITIAL_ESTIMATE_ITEMS);
    const newItem: EstimateItem = {
      ...item,
      id: generateUuid(),
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    items.push(newItem);
    this.setItem('estimate_items', items);

    this.recalculateJobEstimate(item.job_id);

    const estEvt = this.addJobEvent({
      job_id: item.job_id,
      actor_name: actorName || 'Technician',
      event_type: 'estimate_added',
      title: `Estimate Added: ${item.name}`,
      description: `Part: $${item.part_cost} | Labor: $${item.labor_cost} | Total: $${item.total_cost}`,
    });

    this.pushLocalSync('add_estimate_item', { item: newItem, event: estEvt });

    const job = this.getJobById(item.job_id);
    if (job) {
      this.notifyCustomerForJob(
        job,
        'New Estimate Item Added',
        `${item.name} ($${item.total_cost.toFixed(2)}) added to ${job.job_number} for your review.`
      );
    }

    this.broadcast('estimate_items', { eventType: 'INSERT', new: newItem });
    return newItem;
  }

  public updateEstimateItemStatus(
    itemId: string,
    status: 'approved' | 'declined',
    comment?: string,
    customerName?: string
  ): EstimateItem | undefined {
    const items = this.getItem<EstimateItem[]>('estimate_items', INITIAL_ESTIMATE_ITEMS);
    const index = items.findIndex((i) => i.id === itemId);
    if (index === -1) return undefined;

    items[index].status = status;
    if (comment) items[index].customer_comment = comment;
    if (status === 'approved') items[index].approved_at = new Date().toISOString();
    items[index].updated_at = new Date().toISOString();
    this.setItem('estimate_items', items);

    this.recalculateJobEstimate(items[index].job_id);

    const decEvt = this.addJobEvent({
      job_id: items[index].job_id,
      actor_name: customerName || 'Vehicle Owner',
      event_type: 'estimate_decision',
      title: `Estimate ${status.toUpperCase()}: ${items[index].name}`,
      description: comment ? `Owner Note: "${comment}"` : `Item ${status} by owner.`,
      metadata: { item_id: itemId, status },
    });

    this.pushLocalSync('update_estimate_item_status', {
      itemId,
      status,
      comment,
      customerName: customerName || 'Vehicle Owner',
      event: decEvt,
    });

    this.broadcast('estimate_items', { eventType: 'UPDATE', new: items[index] });
    return items[index];
  }

  private recalculateJobEstimate(jobId: string) {
    const items = this.getEstimateItems(jobId);
    const total = items.reduce(
      (acc, curr) => acc + (curr.status !== 'declined' ? curr.total_cost : 0),
      0
    );
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const jobIndex = jobs.findIndex((j) => j.id === jobId);
    if (jobIndex !== -1) {
      jobs[jobIndex].total_estimate = total;
      this.setItem('jobs', jobs);
      this.broadcast('jobs', { eventType: 'UPDATE', new: jobs[jobIndex] });
    }
  }

  // Job Events (Activity Feed)
  public getJobEvents(jobId?: string): JobEvent[] {
    const events = this.getItem<JobEvent[]>('job_events', INITIAL_JOB_EVENTS);
    const sorted = [...events].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return jobId ? sorted.filter((e) => e.job_id === jobId) : sorted;
  }

  public addJobEvent(event: Omit<JobEvent, 'id' | 'created_at'>): JobEvent {
    const events = this.getItem<JobEvent[]>('job_events', INITIAL_JOB_EVENTS);
    const newEvent: JobEvent = {
      ...event,
      id: generateUuid(),
      created_at: new Date().toISOString(),
    };

    events.unshift(newEvent);
    this.setItem('job_events', events);
    this.broadcast('job_events', { eventType: 'INSERT', new: newEvent });
    return newEvent;
  }

  // Media Items
  public getMedia(jobId?: string): MediaItem[] {
    const media = this.getItem<MediaItem[]>('media', INITIAL_MEDIA);
    const sorted = [...media].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return jobId ? sorted.filter((m) => m.job_id === jobId) : sorted;
  }

  public addMedia(
    media: Omit<MediaItem, 'id' | 'created_at'>,
    actorName?: string
  ): MediaItem {
    const list = this.getItem<MediaItem[]>('media', INITIAL_MEDIA);
    const newMedia: MediaItem = {
      ...media,
      id: generateUuid(),
      created_at: new Date().toISOString(),
    };

    list.unshift(newMedia);
    this.setItem('media', list);

    const mediaEvt = this.addJobEvent({
      job_id: media.job_id,
      actor_name: actorName || 'Technician',
      event_type: 'media_uploaded',
      title: 'Visual Proof Attached',
      description: media.caption || 'New inspection photo with defect markup uploaded.',
      metadata: {
        media_id: newMedia.id,
        has_annotations: Boolean(media.annotations?.length),
      },
    });

    this.pushLocalSync('add_media', { media: newMedia, event: mediaEvt });

    const job = this.getJobById(media.job_id);
    if (job) {
      this.notifyCustomerForJob(
        job,
        'Visual Proof Uploaded',
        `Technician attached annotated inspection photo to ${job.job_number}: "${media.caption || 'Defect finding'}".`
      );
    }

    this.broadcast('media', { eventType: 'INSERT', new: newMedia });
    return newMedia;
  }

  public deleteMedia(mediaId: string): boolean {
    const list = this.getItem<MediaItem[]>('media', INITIAL_MEDIA);
    const index = list.findIndex((m) => m.id === mediaId);
    if (index === -1) return false;

    const removed = list.splice(index, 1)[0];
    this.setItem('media', list);
    this.pushLocalSync('delete_media', { mediaId });
    this.broadcast('media', { eventType: 'DELETE', old: removed, new: null });
    return true;
  }

  // Ratings
  public getRatings(jobId?: string): Rating[] {
    const ratings = this.getItem<Rating[]>('ratings', INITIAL_RATINGS);
    return jobId ? ratings.filter((r) => r.job_id === jobId) : ratings;
  }

  public submitRating(data: {
    job_id: string;
    customer_id: string;
    technician_id: string;
    garage_id: string;
    score: number;
    comment?: string;
    actor_name?: string;
  }): { success: boolean; error?: string; rating?: Rating } {
    if (data.score < 1 || data.score > 5) {
      return { success: false, error: 'Rating score must be between 1 and 5 stars.' };
    }

    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const job = jobs.find((j) => j.id === data.job_id);
    if (!job || (job.status !== 'ready' && job.status !== 'completed')) {
      return {
        success: false,
        error: 'Ratings can only be submitted once service is ready or completed.',
      };
    }

    const ratings = this.getItem<Rating[]>('ratings', INITIAL_RATINGS);
    const existingIdx = ratings.findIndex((r) => r.job_id === data.job_id);

    const newRating: Rating = {
      id: existingIdx >= 0 ? ratings[existingIdx].id : generateUuid(),
      job_id: data.job_id,
      customer_id: data.customer_id,
      technician_id: data.technician_id,
      garage_id: data.garage_id,
      score: data.score,
      comment: data.comment?.trim() || undefined,
      created_at: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      ratings[existingIdx] = newRating;
    } else {
      ratings.unshift(newRating);
    }
    this.setItem('ratings', ratings);

    if (existingIdx === -1) {
      const techs = this.getItem<Technician[]>('technicians', INITIAL_TECHNICIANS);
      const tIdx = techs.findIndex((t) => t.id === data.technician_id);
      if (tIdx !== -1) {
        const prevTotal = techs[tIdx].rating_avg * techs[tIdx].rating_count;
        const nextCount = techs[tIdx].rating_count + 1;
        techs[tIdx].rating_count = nextCount;
        techs[tIdx].rating_avg = Number(((prevTotal + data.score) / nextCount).toFixed(2));
        this.setItem('technicians', techs);
      }

      const garages = this.getItem<Garage[]>('garages', INITIAL_GARAGES);
      const gIdx = garages.findIndex((g) => g.id === data.garage_id);
      if (gIdx !== -1) {
        const prevTotal = garages[gIdx].rating_avg * garages[gIdx].rating_count;
        const nextCount = garages[gIdx].rating_count + 1;
        garages[gIdx].rating_count = nextCount;
        garages[gIdx].rating_avg = Number(((prevTotal + data.score) / nextCount).toFixed(2));
        this.setItem('garages', garages);
      }
    }

    const ratingEvt = this.addJobEvent({
      job_id: data.job_id,
      actor_name: data.actor_name || 'Vehicle Owner',
      event_type: 'rating_submitted',
      title: `Customer Rated Service ${data.score}/5 Stars`,
      description: data.comment?.trim()
        ? `"${data.comment.trim()}"`
        : 'Verified customer satisfaction review submitted.',
      metadata: { score: data.score, technician_id: data.technician_id },
    });

    this.pushLocalSync('submit_rating', { rating: newRating, event: ratingEvt });

    this.broadcast('ratings', {
      eventType: existingIdx >= 0 ? 'UPDATE' : 'INSERT',
      new: newRating,
    });
    this.broadcast('jobs', { eventType: 'UPDATE', new: job });
    return { success: true, rating: newRating };
  }

  // Notifications
  public isSmsAlertsEnabled(): boolean {
    return this.getItem<boolean>('sms_alerts_enabled', true);
  }

  public setSmsAlertsEnabled(enabled: boolean): void {
    this.setItem('sms_alerts_enabled', enabled);
    this.broadcast('notifications', { eventType: 'UPDATE', new: { smsEnabled: enabled } });
  }

  public getNotifications(jobId?: string): NotificationLog[] {
    const list = this.getItem<NotificationLog[]>('notifications', []);
    return jobId ? list.filter((n) => n.job_id === jobId) : list;
  }

  public markNotificationRead(notificationId: string): void {
    const list = this.getNotifications().map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    this.setItem('notifications', list);
    this.pushLocalSync('mark_notification_read', { notificationId });
    this.broadcast('notifications', { eventType: 'UPDATE', new: null });
  }

  public markAllNotificationsRead(userId?: string): void {
    const list = this.getNotifications().map((n) => ({ ...n, read: true }));
    this.setItem('notifications', list);
    this.pushLocalSync('mark_notifications_read', { userId });
    this.broadcast('notifications', { eventType: 'UPDATE', new: null });
  }

  private notifyCustomerForJob(job: Job, title: string, message: string) {
    const recipientName = job.customer?.full_name || 'Vehicle Owner';
    const recipientPhone = job.customer?.phone;
    void this.dispatchNotification({
      job_id: job.id,
      title,
      message,
      recipient_name: recipientName,
      recipient_phone: recipientPhone,
    });
  }

  public async dispatchNotification(params: {
    job_id: string;
    title: string;
    message: string;
    recipient_name: string;
    recipient_phone?: string;
  }): Promise<NotificationLog> {
    const smsEnabled = this.isSmsAlertsEnabled();
    const entry: NotificationLog = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      job_id: params.job_id,
      channel: smsEnabled && params.recipient_phone ? 'sms' : 'in_app',
      recipient_name: params.recipient_name,
      recipient_phone: params.recipient_phone,
      title: params.title,
      message: params.message,
      status: 'simulated',
      provider: 'demo_hub',
      read: false,
      created_at: new Date().toISOString(),
    };

    const list = this.getNotifications();
    list.unshift(entry);
    this.setItem('notifications', list.slice(0, 50));
    this.pushLocalSync('add_notification', { notification: entry });
    this.broadcast('notifications', { eventType: 'INSERT', new: entry });

    if (typeof window !== 'undefined' && smsEnabled && params.recipient_phone) {
      try {
        const res = await fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: params.recipient_phone,
            title: params.title,
            message: params.message,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            status?: 'sent' | 'simulated';
            provider?: 'twilio' | 'demo_hub';
          };
          const current = this.getNotifications();
          const idx = current.findIndex((n) => n.id === entry.id);
          if (idx !== -1) {
            current[idx].status = data.status || 'simulated';
            current[idx].provider = data.provider || 'demo_hub';
            this.setItem('notifications', current);
            this.broadcast('notifications', { eventType: 'UPDATE', new: current[idx] });
            return current[idx];
          }
        }
      } catch {
        // Keep local simulated notification
      }
    }

    return entry;
  }

  // Local Disk Upload (/api/upload -> web/public/uploads/<folder>)
  public async uploadFileToStorage(
    folder: 'vehicles' | 'avatars' | 'bookings' | 'chat' | 'garages' | 'inspection-media',
    file: File
  ): Promise<string | null> {
    if (!this.isLocalHttpSyncAvailable()) return null;
    try {
      const formData = new FormData();
      formData.append('folder', folder);
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { ok?: boolean; url?: string };
      return json.ok && json.url ? json.url : null;
    } catch {
      return null;
    }
  }

  // Book Service
  public bookService(params: {
    customer_id: string;
    vehicle_id: string;
    garage_id: string;
    bay_number: string;
    service_type: string;
    booking_date?: string;
    preferred_time?: string;
    customer_concern?: string;
    intake_mileage?: number;
    actor_name?: string;
  }): Job {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const jobNumber = `SS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const bookingReference = `BK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const newJob: Job = {
      id: generateUuid(),
      job_number: jobNumber,
      booking_reference: bookingReference,
      customer_id: params.customer_id,
      vehicle_id: params.vehicle_id,
      garage_id: params.garage_id,
      bay_number: params.bay_number || 'Intake Queue',
      status: 'checked_in',
      service_type: params.service_type,
      booking_date: params.booking_date || new Date().toISOString(),
      preferred_time: params.preferred_time || '10:00 AM',
      intake_mileage: params.intake_mileage,
      customer_concern: params.customer_concern,
      current_stage_notes: `Booked online (${params.service_type} • Ref: ${bookingReference}). Awaiting technician assignment.`,
      total_estimate: 0,
      total_actual: 0,
      payment_status: 'unpaid',
      paid_amount: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    this.setItem('jobs', jobs);

    const initEvt = this.addJobEvent({
      job_id: newJob.id,
      actor_id: params.customer_id,
      actor_name: params.actor_name || 'Vehicle Owner',
      event_type: 'status_change',
      title: `Booking Confirmed (${bookingReference})`,
      description: `${params.service_type} scheduled for ${params.preferred_time || 'selected slot'}. Digital Job Card ${jobNumber} created.`,
      metadata: {
        status: 'checked_in',
        service_type: params.service_type,
        booking_reference: bookingReference,
      },
    });

    this.pushLocalSync('book_service', { job: newJob, event: initEvt });
    this.broadcast('jobs', { eventType: 'INSERT', new: newJob });
    return this.getJobById(newJob.id)!;
  }

  // Service Bays
  public getServiceBays(garageId?: string): ServiceBay[] {
    const bays = this.getItem<ServiceBay[]>('service_bays', []);
    return garageId ? bays.filter((b) => b.garage_id === garageId) : bays;
  }

  public addServiceBay(params: {
    garage_id: string;
    bay_name: string;
    bay_type: string;
  }): ServiceBay {
    const bays = this.getServiceBays();
    const newBay: ServiceBay = {
      id: generateUuid(),
      garage_id: params.garage_id,
      bay_name: params.bay_name.trim(),
      bay_type: params.bay_type.trim() || 'General Service',
      status: 'available',
      assigned_job_id: null,
      created_at: new Date().toISOString(),
    };
    bays.push(newBay);
    this.setItem('service_bays', bays);
    this.pushLocalSync('add_service_bay', { bay: newBay });
    this.broadcast('service_bays', { eventType: 'INSERT', new: newBay });
    return newBay;
  }

  public updateServiceBayStatus(
    bayId: string,
    status: 'available' | 'occupied' | 'maintenance',
    assignedJobId?: string | null
  ): void {
    const bays = this.getServiceBays();
    const idx = bays.findIndex((b) => b.id === bayId);
    if (idx === -1) return;
    bays[idx] = {
      ...bays[idx],
      status,
      assigned_job_id: assignedJobId !== undefined ? assignedJobId : bays[idx].assigned_job_id,
    };
    this.setItem('service_bays', bays);
    this.pushLocalSync('update_service_bay_status', {
      bayId,
      status,
      assignedJobId,
    });
    this.broadcast('service_bays', { eventType: 'UPDATE', new: bays[idx] });
  }

  // Payments
  public getPayments(customerId?: string): PaymentRecord[] {
    const list = this.getItem<PaymentRecord[]>('payments', []);
    const sorted = [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return customerId ? sorted.filter((p) => p.customer_id === customerId) : sorted;
  }

  public async createPayment(params: {
    job_id: string;
    customer_id: string;
    garage_id: string;
    amount: number;
    method: string;
  }): Promise<{ success: boolean; error?: string; payment?: PaymentRecord }> {
    const newPayment: PaymentRecord = {
      id: generateUuid(),
      job_id: params.job_id,
      customer_id: params.customer_id,
      garage_id: params.garage_id,
      amount: Number(params.amount.toFixed(2)),
      method: params.method,
      transaction_ref: `TXN-${Date.now().toString().slice(-8)}`,
      status: 'paid',
      created_at: new Date().toISOString(),
    };

    const list = this.getPayments();
    list.unshift(newPayment);
    this.setItem('payments', list);

    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const jIdx = jobs.findIndex((j) => j.id === params.job_id);
    if (jIdx !== -1) {
      jobs[jIdx] = {
        ...jobs[jIdx],
        payment_status: 'paid',
        paid_amount: newPayment.amount,
        paid_at: newPayment.created_at,
        updated_at: new Date().toISOString(),
      };
      this.setItem('jobs', jobs);
      this.broadcast('jobs', { eventType: 'UPDATE', new: jobs[jIdx] });
    }

    const evt = this.addJobEvent({
      job_id: params.job_id,
      actor_id: params.customer_id,
      actor_name: 'Vehicle Owner',
      event_type: 'note_added',
      title: `Payment Confirmed ($${newPayment.amount.toFixed(2)})`,
      description: `Paid via ${params.method}. Reference: ${newPayment.transaction_ref}`,
      metadata: { transaction_ref: newPayment.transaction_ref },
    });

    await this.pushLocalSyncAsync('create_payment', { payment: newPayment, event: evt });
    this.broadcast('payments', { eventType: 'INSERT', new: newPayment });
    return { success: true, payment: newPayment };
  }

  // Profile & Admin Operations
  public async updateProfileRecord(
    profileId: string,
    updates: Partial<
      Pick<
        Profile,
        | 'full_name'
        | 'phone'
        | 'address'
        | 'city'
        | 'state'
        | 'postal_code'
        | 'avatar_url'
        | 'is_active'
        | 'experience'
        | 'specialization'
        | 'service_center_details'
      >
    >
  ): Promise<{ success: boolean; error?: string }> {
    const profiles = this.getProfiles();
    const idx = profiles.findIndex((p) => p.id === profileId);
    if (idx !== -1) {
      profiles[idx] = { ...profiles[idx], ...updates, updated_at: new Date().toISOString() };
      this.setItem('profiles', profiles);
      this.broadcast('profiles', { eventType: 'UPDATE', new: profiles[idx] });
    }
    const res = await this.pushLocalSyncAsync('update_profile', { profileId, updates });
    return { success: res.ok, error: res.error };
  }

  public async approveOrRejectMechanic(
    profileId: string,
    approvalStatus: 'approved' | 'rejected',
    garageId?: string
  ): Promise<{ success: boolean; error?: string }> {
    const profiles = this.getProfiles();
    const target = profiles.find((p) => p.id === profileId);
    const resolvedGarageId = garageId || target?.garage_id || this.getGarages()[0]?.id;

    if (target) {
      const idx = profiles.findIndex((p) => p.id === profileId);
      profiles[idx] = {
        ...target,
        approval_status: approvalStatus,
        garage_id: resolvedGarageId || target.garage_id,
      };
      this.setItem('profiles', profiles);
      this.broadcast('profiles', { eventType: 'UPDATE', new: profiles[idx] });
    }

    const res = await this.pushLocalSyncAsync('approve_or_reject_mechanic', {
      profileId,
      approvalStatus,
      garageId: resolvedGarageId,
    });
    return { success: res.ok, error: res.error };
  }

  public async assignJobMechanicAndBay(
    jobId: string,
    technicianId: string,
    bayNumber: string,
    actorName?: string
  ): Promise<{ success: boolean; error?: string }> {
    const jobs = this.getItem<Job[]>('jobs', INITIAL_JOBS);
    const idx = jobs.findIndex((j) => j.id === jobId);
    if (idx === -1) return { success: false, error: 'Job not found' };

    const updatedAt = new Date().toISOString();
    jobs[idx] = {
      ...jobs[idx],
      technician_id: technicianId || undefined,
      bay_number: bayNumber,
      updated_at: updatedAt,
    };
    this.setItem('jobs', jobs);

    const tech = this.getTechnicians().find((t) => t.id === technicianId);
    this.addJobEvent({
      job_id: jobId,
      actor_name: actorName || 'Service Center Admin',
      event_type: 'note_added',
      title: 'Technician & Bay Assigned',
      description: `Assigned ${tech ? tech.name : 'technician'} to ${bayNumber}.`,
    });

    const res = await this.pushLocalSyncAsync('assign_job_mechanic_bay', {
      jobId,
      technicianId,
      bayNumber,
      actorName,
    });
    this.broadcast('jobs', { eventType: 'UPDATE', new: jobs[idx] });
    return { success: res.ok, error: res.error };
  }

  public async getNearbyServiceCenters(params: {
    lat?: number | null;
    lng?: number | null;
    radiusKm?: number;
    search?: string;
  }): Promise<Garage[]> {
    const { lat = null, lng = null, radiusKm = 50, search = '' } = params;

    if (this.isLocalHttpSyncAvailable()) {
      try {
        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'nearby_garages',
            payload: { lat, lng, radiusKm, search },
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as { garages?: Garage[] };
          if (Array.isArray(json.garages)) return json.garages;
        }
      } catch {
        // Fallback to local cached garages
      }
    }

    const q = search.trim().toLowerCase();
    const toRad = (d: number) => (d * Math.PI) / 180;
    const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
      const R = 6371;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    return this.getGarages()
      .filter((g) => g.is_active !== false)
      .map((g) => {
        const dist =
          lat != null && lng != null && g.latitude != null && g.longitude != null
            ? haversine(lat, lng, g.latitude, g.longitude)
            : null;
        return { ...g, distance_km: dist };
      })
      .filter((g) => {
        if (lat != null && lng != null && g.distance_km != null && g.distance_km > radiusKm) {
          return false;
        }
        if (!q) return true;
        const hay = [
          g.name,
          g.address,
          g.city,
          g.state,
          g.postal_code,
          ...(g.services_offered || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (a.distance_km != null && b.distance_km != null) return a.distance_km - b.distance_km;
        return b.rating_avg - a.rating_avg;
      });
  }

  public async createGarageRecord(params: {
    name: string;
    address: string;
    city?: string;
    state?: string;
    postal_code?: string;
    latitude?: number;
    longitude?: number;
    phone: string;
    email?: string;
    operating_hours?: string;
    services_offered?: string[];
    image_url?: string;
    total_bays?: number;
  }): Promise<{ success: boolean; error?: string; garage?: Garage }> {
    const lat = Number(params.latitude);
    const lng = Number(params.longitude);
    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      return {
        success: false,
        error: 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.',
      };
    }

    const newGarage: Garage = {
      id: generateUuid(),
      name: params.name.trim(),
      address: params.address.trim(),
      city: params.city?.trim() || undefined,
      state: params.state?.trim() || undefined,
      postal_code: params.postal_code?.trim() || undefined,
      latitude: lat,
      longitude: lng,
      phone: params.phone.trim(),
      email: params.email?.trim() || undefined,
      operating_hours: params.operating_hours?.trim() || 'Mon-Sat: 8:00 AM - 7:00 PM',
      services_offered: params.services_offered || [
        'General Service',
        'Brake Service',
        'Oil Change',
      ],
      image_url: params.image_url?.trim() || undefined,
      is_active: true,
      rating_avg: 5.0,
      rating_count: 0,
      total_bays: params.total_bays || 6,
      created_at: new Date().toISOString(),
    };
    const garages = this.getGarages();
    garages.push(newGarage);
    this.setItem('garages', garages);
    await this.pushLocalSyncAsync('create_garage', { garage: newGarage });
    this.broadcast('garages', { eventType: 'INSERT', new: newGarage });
    return { success: true, garage: newGarage };
  }

  public async toggleGarageActive(
    garageId: string,
    isActive: boolean
  ): Promise<{ success: boolean; error?: string }> {
    const garages = this.getGarages().map((g) =>
      g.id === garageId ? { ...g, is_active: isActive } : g
    );
    this.setItem('garages', garages);
    const res = await this.pushLocalSyncAsync('toggle_garage_active', { garageId, isActive });
    this.broadcast('garages', { eventType: 'UPDATE', new: garages });
    return { success: res.ok, error: res.error };
  }

  // Messages
  public getMessages(jobId?: string): ChatMessage[] {
    const list = this.getItem<ChatMessage[]>('messages', []);
    const sorted = [...list].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    return jobId ? sorted.filter((m) => m.job_id === jobId) : sorted;
  }

  public async addMessage(
    msg: Omit<ChatMessage, 'id' | 'created_at'>,
    recipientId?: string | null
  ): Promise<ChatMessage> {
    const created: ChatMessage = {
      ...msg,
      id: generateUuid(),
      created_at: new Date().toISOString(),
    };
    const list = this.getMessages();
    list.push(created);
    this.setItem('messages', list);
    await this.pushLocalSyncAsync('add_message', { message: created, recipientId });
    this.broadcast('messages', { eventType: 'INSERT', new: created });
    return created;
  }

  public async markMessagesRead(jobId: string, readerId: string): Promise<void> {
    const list = this.getMessages().map((m) =>
      m.job_id === jobId && m.sender_id !== readerId ? { ...m, is_read: true } : m
    );
    this.setItem('messages', list);
    await this.pushLocalSyncAsync('mark_messages_read', { jobId, readerId });
  }

  // Admin Audit Logs
  public getAuditLogs(): AdminAuditLog[] {
    return this.getItem<AdminAuditLog[]>('admin_audit_logs', []);
  }

  public async addAuditLog(log: Omit<AdminAuditLog, 'id' | 'created_at'>): Promise<void> {
    const created: AdminAuditLog = {
      ...log,
      id: generateUuid(),
      created_at: new Date().toISOString(),
    };
    const list = this.getAuditLogs();
    list.unshift(created);
    this.setItem('admin_audit_logs', list);
    await this.pushLocalSyncAsync('add_audit_log', { log: created });
  }

  // Reset to initial demo state
  public resetToDemo(): void {
    if (typeof window === 'undefined') return;
    const clearStorage = () => {
      this.clearLocalCache();
      window.location.reload();
    };
    if (this.isLocalHttpSyncAvailable()) {
      void fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_demo', payload: {} }),
      }).finally(clearStorage);
      return;
    }
    clearStorage();
  }
}

export const store = new ReactiveStore();
