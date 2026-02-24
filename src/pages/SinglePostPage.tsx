"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth, Post, UserProfile } from "../context/AuthContext";
import PostItem from "../components/social/PostItem";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Frown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { showError } from "../utils/toast";

const SinglePostPage = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const {
    currentUser,
    userProfile,
    userRole,
    getPostById,
    deletePost,
    updatePost,
    reportPost,
    reportComment,
    toggleReaction,
    getUserReaction,
    getUsersForReaction,
    addCommentToPost,
    getCommentsForPost,
    deleteComment,
    toggleCommentReaction,
    getCommentReaction,
  } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = userRole === "admin";

  const getInitials = useCallback((email: string | null) => {
    if (!email) return "US";
    const parts = email.split('@')[0].split('.');
    return parts.map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  }, []);

  const handleImageClick = useCallback((imageUrl: string) => {
    // Implementar lógica para abrir imagem em modal, se necessário
    console.log("Image clicked:", imageUrl);
  }, []);

  const handlePostUpdated = useCallback((updatedPost: Post) => {
    setPost(updatedPost);
  }, []);

  useEffect(() => {
    const fetchPost = async () => {
      if (!postId) {
        setError("ID do post não fornecido.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const fetchedPost = await getPostById(postId);
        if (fetchedPost) {
          setPost(fetchedPost);
        } else {
          setError("Post não encontrado.");
        }
      } catch (err) {
        console.error("Erro ao buscar post:", err);
        setError("Erro ao carregar o post.");
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId, getPostById]);

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto p-4">
          <Button variant="ghost" className="mb-4" onClick={() => navigate("/social-feed")}>
            <ArrowLeft className="h-5 w-5 mr-2" /> Voltar para o Feed
          </Button>
          <Skeleton className="w-full h-64 rounded-lg mb-8" />
          <Skeleton className="w-full h-40 rounded-lg" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
          <div className="text-center flex flex-col items-center">
            <Frown className="h-20 w-20 text-muted-foreground mb-6" />
            <h1 className="text-3xl font-bold mb-4">Erro</h1>
            <p className="text-lg text-muted-foreground mb-8">{error}</p>
            <Button onClick={() => navigate("/social-feed")}>
              <ArrowLeft className="h-5 w-5 mr-2" /> Voltar para o Feed
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  if (!post) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-4">
          <div className="text-center flex flex-col items-center">
            <Frown className="h-20 w-20 text-muted-foreground mb-6" />
            <h1 className="text-3xl font-bold mb-4">Post não encontrado</h1>
            <p className="text-lg text-muted-foreground mb-8">O post que você está procurando não existe ou foi removido.</p>
            <Button onClick={() => navigate("/social-feed")}>
              <ArrowLeft className="h-5 w-5 mr-2" /> Voltar para o Feed
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-4 max-w-2xl">
        <Button variant="ghost" className="mb-4" onClick={() => navigate("/social-feed")}>
          <ArrowLeft className="h-5 w-5 mr-2" /> Voltar para o Feed
        </Button>

        <PostItem
          post={post}
          currentUserUid={currentUser?.uid}
          userRole={userRole}
          isAdmin={isAdmin}
          getInitials={getInitials}
          onDeletePost={deletePost}
          updatePost={updatePost}
          reportPost={reportPost}
          reportComment={reportComment}
          toggleReaction={toggleReaction}
          getUserReaction={getUserReaction}
          getUsersForReaction={getUsersForReaction}
          addCommentToPost={addCommentToPost}
          getCommentsForPost={getCommentsForPost}
          deleteComment={deleteComment}
          onImageClick={handleImageClick}
          toggleCommentReaction={toggleCommentReaction}
          getCommentReaction={getCommentReaction}
          onPostUpdated={handlePostUpdated}
        />
      </div>
    </Layout>
  );
};

export default SinglePostPage;