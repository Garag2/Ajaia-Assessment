export type AccessRole = "owner" | "editor" | "viewer";
export type ShareRole = "editor" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  color: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  contentHtml: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Share {
  documentId: string;
  userId: string;
  role: ShareRole;
  createdAt: string;
}

export interface DbData {
  version: 1;
  users: User[];
  documents: DocumentRecord[];
  shares: Share[];
}

export interface Collaborator {
  userId: string;
  name: string;
  email: string;
  color: string;
  role: AccessRole;
  isOwner: boolean;
}

export interface DocumentSummary {
  id: string;
  title: string;
  excerpt: string;
  ownerId: string;
  ownerName: string;
  access: AccessRole;
  createdAt: string;
  updatedAt: string;
  collaboratorCount: number;
}

export interface DocumentDetail {
  document: DocumentRecord;
  access: AccessRole;
  owner: User;
  collaborators: Collaborator[];
}
